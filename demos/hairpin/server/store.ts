// Port of server/internal/store. The Go version keeps its state in SQLite and
// runs every operation in a transaction; here the tables are plain arrays and
// `tx` puts them back as they were when an operation fails.
import { CHASSIS, JOBS, LIVERIES, RUBY_PACKS, UPGRADES } from "./content.ts";
import * as g from "./game.ts";
import { newPCG, pickAny, randomID, randomUint64, type Rand } from "./rng.ts";
import type { Build, Drop, DriverStats, EquipBonus, Item, Job, Rarity, StatName, UpgradeCategory, UpgradeTiers } from "./types.ts";

export type ErrorKind =
  | "not_found" | "insufficient" | "invalid" | "job_active" | "job_not_done" | "no_job"
  | "no_races" | "max_tier" | "no_opponent" | "already_owned" | "offer_taken";

export class GameError extends Error {
  readonly kind: ErrorKind;
  constructor(kind: ErrorKind) {
    super(kind);
    this.kind = kind;
  }
}
const fail = (kind: ErrorKind): never => {
  throw new GameError(kind);
};

export const STARTING_CASH = 500;
export const STARTING_RUBIES = 50;

export interface PlayerRow {
  id: string;
  device: string | null;
  display_name: string;
  is_bot: boolean;
  cash: number;
  rubies: number;
  driver_level: number;
  driver_xp: number;
  unspent_points: number;
  base_stats: DriverStats;
  chassis_id: string;
  upgrades: UpgradeTiers;
  livery_id: string;
  ladder_rank: number;
  wins: number;
  losses: number;
  free_races: number;
  extra_races_used: number;
  /** Unix seconds, like every stored time. */
  races_reset_at: number;
  created_at: number;
}

interface InventoryRow {
  id: number;
  player_id: string;
  item_id: string;
  slot: string;
  quality: number;
  equipped: boolean;
  source: string;
  acquired_at: number;
}

interface JobRow {
  id: number;
  player_id: string;
  job_id: string;
  started_at: number;
  completes_at: number;
}

interface RaceRow {
  id: string;
  challenger_id: string;
  opponent_name: string;
  cash: number;
  xp: number;
  rank_before: number;
  rank_after: number;
  drop_item_id: string | null;
  replay: g.RaceResult;
  created_at: number;
}

interface Tables {
  players: PlayerRow[];
  inventory: InventoryRow[];
  /** Unclaimed jobs only: at most one per player. */
  jobs: JobRow[];
  liveries: { player_id: string; livery_id: string }[];
  races: RaceRow[];
  shopPurchases: { player_id: string; offer_id: string; day_key: string }[];
  receipts: string[];
  nextID: number;
}

const iso = (unix: number) => new Date(unix * 1000).toISOString();

/** The JSON a client sees. */
export const playerView = ({ device: _device, ...p }: PlayerRow) => ({
  ...p,
  driver_xp_to_next: g.xpToNext(p.driver_level),
  races_reset_at: iso(p.races_reset_at),
  created_at: iso(p.created_at),
});

function itemView(row: InventoryRow) {
  const def = g.itemByID(row.item_id) as Item;
  return {
    id: row.id, item_id: row.item_id, name: def.name, slot: row.slot, rarity: def.rarity, flavour: def.flavour,
    quality: row.quality, equipped: row.equipped, source: row.source,
    sell_value: g.sellValue(def, row.quality), acquired_at: iso(row.acquired_at),
  };
}

export interface StoreOptions {
  /** Divides every job timer, like HAIRPIN_TIME_SCALE. */
  timeScale?: number;
  /** Milliseconds. */
  now?: () => number;
}

export class Store {
  private db: Tables = {
    players: [], inventory: [], jobs: [], liveries: [], races: [], shopPurchases: [], receipts: [], nextID: 1,
  };
  private readonly timeScale: number;
  readonly now: () => number;

  constructor(opts: StoreOptions = {}) {
    this.timeScale = opts.timeScale && opts.timeScale > 0 ? opts.timeScale : 1;
    this.now = opts.now ?? Date.now;
  }

  private unix = () => Math.floor(this.now() / 1000);

  private tx<T>(fn: () => T): T {
    // Races are only ever appended, so their length is enough to undo them.
    const { races, ...rest } = this.db;
    const before = structuredClone(rest);
    const raceCount = races.length;
    try {
      return fn();
    } catch (err) {
      races.length = raceCount;
      this.db = { ...before, races };
      throw err;
    }
  }

  // --- accounts ---

  getPlayer(id: string): PlayerRow {
    return this.db.players.find((p) => p.id === id) ?? fail("not_found");
  }

  /** Every ladder rank in order. Used by the tests. */
  ranks = () => this.db.players.map((p) => p.ladder_rank).sort((a, b) => a - b);

  ensurePlayer(device: string): { player: PlayerRow; created: boolean } {
    const known = this.db.players.find((p) => p.device === device);
    if (known) return { player: known, created: false };
    const bottom = this.db.players.reduce((m, p) => Math.max(m, p.ladder_rank), 0);
    const player: PlayerRow = {
      id: randomID(), device, display_name: pickAny(HANDLE_PREFIXES) + pickAny(HANDLE_SUFFIXES), is_bot: false,
      cash: STARTING_CASH, rubies: STARTING_RUBIES, driver_level: 1, driver_xp: 0, unspent_points: 0,
      base_stats: g.driverStats(g.STARTING_STAT), chassis_id: g.STARTER_CHASSIS,
      upgrades: { engine: 0, turbo: 0, tires: 0, suspension: 0, weight: 0 },
      livery_id: g.STARTER_LIVERY, ladder_rank: bottom + 1, wins: 0, losses: 0,
      free_races: g.FREE_RACES_PER_DAY, extra_races_used: 0,
      races_reset_at: g.nextDailyReset(this.now()) / 1000, created_at: this.unix(),
    };
    this.db.players.push(player);
    this.db.liveries.push({ player_id: player.id, livery_id: g.STARTER_LIVERY });
    return { player, created: true };
  }

  setDisplayName(playerID: string, name: string) {
    this.getPlayer(playerID).display_name = name;
  }

  // --- ladder rivals ---

  /** Fills the ladder, strongest at rank 1. Same seed and draw order as the Go server. */
  seedBots(count: number) {
    const rng = newPCG(0x746f756765n, BigInt(count));
    const now = this.unix();
    for (let i = 0; i < count; i++) {
      let strength = 1 - i / count;
      strength = g.clamp01(strength * strength * 0.55 + strength * 0.45);
      const id = randomID();
      const upgrades = botTiers(rng, strength);
      const level = 1 + Math.trunc(strength * 44) + rng.intN(3);
      const base_stats = botStats(rng, level);
      const chassis_id = botChassis(rng, strength);
      const display_name = botName(rng);
      const livery_id = LIVERIES[rng.intN(LIVERIES.length)].id;
      const wins = Math.trunc(strength * 120) + rng.intN(20);
      const losses = Math.trunc((1 - strength) * 60) + rng.intN(20);
      this.db.players.push({
        id, device: null, display_name, is_bot: true, cash: 0, rubies: 0, driver_level: level, driver_xp: 0,
        unspent_points: 0, base_stats, chassis_id, upgrades, livery_id, ladder_rank: i + 1, wins, losses,
        free_races: 0, extra_races_used: 0, races_reset_at: g.nextDailyReset(this.now()) / 1000, created_at: now,
      });
      for (const drop of botItems(rng, strength)) this.insertItem(id, drop, "seed").equipped = true;
    }
  }

  // --- builds ---

  private equippedRows = (playerID: string) => this.db.inventory.filter((i) => i.player_id === playerID && i.equipped);

  /** Always recomputed from tiers and equipment. There is no stored stat to tamper with. */
  buildFor(p: PlayerRow): { build: Build; equipped: ReturnType<typeof itemView>[] } {
    const rows = this.equippedRows(p.id);
    const total = g.sumBonuses(rows.map((r) => g.itemBonus(g.itemByID(r.item_id) as Item, r.quality)));
    return {
      build: {
        car: g.computeCar(p.chassis_id, p.upgrades, total),
        driver: g.addStats(p.base_stats, total.driver),
      },
      equipped: rows.map(itemView),
    };
  }

  // --- garage ---

  garageOptions(p: PlayerRow, current: Build) {
    const base = g.overallRating(current);
    const stock = g.computeCar(p.chassis_id, p.upgrades, g.noBonus());
    const equipment: EquipBonus = {
      ...g.noBonus(),
      power: current.car.power - stock.power,
      grip: current.car.grip - stock.grip,
      handling: current.car.handling - stock.handling,
      braking: current.car.braking - stock.braking,
      weight_kg: current.car.weight - stock.weight,
    };
    return g.CATEGORIES.map((category) => {
      const table = UPGRADES[category];
      const tier = p.upgrades[category];
      const row = { category, label: table.label, tier, max_tier: g.MAX_TIER, tier_name: table.names[tier] };
      if (tier >= g.MAX_TIER) return { ...row, affordable: false, maxed: true };
      const next = { ...p.upgrades, [category]: tier + 1 };
      const preview = { ...current, car: g.computeCar(p.chassis_id, next, equipment) };
      return {
        ...row,
        next_tier_name: table.names[tier + 1],
        next_cost: table.cost[tier + 1],
        affordable: p.cash >= table.cost[tier + 1],
        maxed: false,
        rating_delta: g.round2(g.overallRating(preview) - base),
      };
    });
  }

  buyUpgrade(playerID: string, category: string) {
    if (!g.CATEGORIES.includes(category as UpgradeCategory)) fail("invalid");
    const cat = category as UpgradeCategory;
    return this.tx(() => {
      const p = this.getPlayer(playerID);
      const tier = p.upgrades[cat];
      if (tier >= g.MAX_TIER) fail("max_tier");
      const paid = UPGRADES[cat].cost[tier + 1];
      if (p.cash < paid) fail("insufficient");
      p.cash -= paid;
      p.upgrades[cat] = tier + 1;
      return { player: p, paid };
    });
  }

  allocateStat(playerID: string, stat: string, points: number): PlayerRow {
    if (points <= 0 || !g.STAT_NAMES.includes(stat as StatName)) fail("invalid");
    const p = this.getPlayer(playerID);
    if (p.unspent_points < points) fail("insufficient");
    p.unspent_points -= points;
    p.base_stats[stat as StatName] += points;
    return p;
  }

  // --- liveries: paint only ---

  private ownsLivery = (playerID: string, id: string) =>
    this.db.liveries.some((l) => l.player_id === playerID && l.livery_id === id);

  liveries = (p: PlayerRow) =>
    LIVERIES.map((l) => ({ ...l, owned: this.ownsLivery(p.id, l.id), equipped: p.livery_id === l.id }));

  buyLivery(playerID: string, liveryID: string): PlayerRow {
    const def = LIVERIES.find((l) => l.id === liveryID) ?? fail("invalid");
    const p = this.getPlayer(playerID);
    if (this.ownsLivery(playerID, liveryID)) fail("already_owned");
    if (def.price_rubies > 0) {
      if (p.rubies < def.price_rubies) fail("insufficient");
      p.rubies -= def.price_rubies;
    } else {
      if (p.cash < def.price_cash) fail("insufficient");
      p.cash -= def.price_cash;
    }
    this.db.liveries.push({ player_id: playerID, livery_id: liveryID });
    return p;
  }

  equipLivery(playerID: string, liveryID: string) {
    if (!LIVERIES.some((l) => l.id === liveryID)) fail("invalid");
    if (!this.ownsLivery(playerID, liveryID)) fail("not_found");
    this.getPlayer(playerID).livery_id = liveryID;
  }

  // --- items ---

  private insertItem(playerID: string, drop: Drop, source: string): InventoryRow {
    const def = g.itemByID(drop.item_id) ?? fail("invalid");
    const row: InventoryRow = {
      id: this.db.nextID++, player_id: playerID, item_id: def.id, slot: def.slot, quality: drop.quality,
      equipped: false, source, acquired_at: this.unix(),
    };
    this.db.inventory.push(row);
    return row;
  }

  inventory = (playerID: string) =>
    this.db.inventory
      .filter((i) => i.player_id === playerID)
      .sort((a, b) => Number(b.equipped) - Number(a.equipped) || b.acquired_at - a.acquired_at)
      .map(itemView);

  private itemRow = (playerID: string, id: number) =>
    this.db.inventory.find((i) => i.id === id && i.player_id === playerID) ?? fail("not_found");

  equip(playerID: string, id: number) {
    const row = this.itemRow(playerID, id);
    if (row.equipped) return;
    // One item per slot.
    for (const other of this.equippedRows(playerID)) if (other.slot === row.slot) other.equipped = false;
    row.equipped = true;
  }

  unequip(playerID: string, id: number) {
    this.itemRow(playerID, id).equipped = false;
  }

  sell(playerID: string, id: number): number {
    const row = this.itemRow(playerID, id);
    if (row.equipped) fail("invalid");
    const value = g.sellValue(g.itemByID(row.item_id) as Item, row.quality);
    this.db.inventory = this.db.inventory.filter((i) => i !== row);
    this.getPlayer(playerID).cash += value;
    return value;
  }

  // --- jobs: the timer is the server's clock ---

  private jobMs = (def: Job) => Math.max(1000, (def.seconds * 1000) / this.timeScale);

  jobBoard = (p: PlayerRow) =>
    JOBS.map(({ seconds: _s, drop_quality: _q, ...j }, i) => ({
      ...j,
      duration_seconds: Math.trunc(this.jobMs(JOBS[i]) / 1000),
      locked: p.driver_level < j.min_level,
      unlocks_at_level: j.min_level,
    }));

  private jobRow = (playerID: string) => this.db.jobs.find((j) => j.player_id === playerID);

  activeJob(playerID: string) {
    const row = this.jobRow(playerID);
    if (!row) return null;
    const def = JOBS.find((j) => j.id === row.job_id) as Job;
    const remaining = Math.max(0, row.completes_at * 1000 - this.now());
    return {
      id: row.id, job_id: row.job_id, name: def.name, tier: def.tier,
      started_at: iso(row.started_at), completes_at: iso(row.completes_at),
      remaining_seconds: Math.trunc(remaining / 1000), ready: remaining <= 0, rush_rubies: g.rushCost(remaining),
      cash: def.cash, xp: def.xp,
    };
  }

  startJob(playerID: string, jobID: string) {
    const def = JOBS.find((j) => j.id === jobID) ?? fail("invalid");
    if (this.getPlayer(playerID).driver_level < def.min_level) fail("invalid");
    if (this.jobRow(playerID)) fail("job_active");
    this.db.jobs.push({
      id: this.db.nextID++, player_id: playerID, job_id: def.id,
      started_at: this.unix(), completes_at: Math.floor((this.now() + this.jobMs(def)) / 1000),
    });
    return this.activeJob(playerID);
  }

  claimJob(playerID: string) {
    return this.tx(() => {
      const job = this.activeJob(playerID) ?? fail("no_job");
      if (!job.ready) fail("job_not_done");
      const def = JOBS.find((j) => j.id === job.job_id) as Job;
      this.db.jobs = this.db.jobs.filter((j) => j.id !== job.id);

      const p = this.getPlayer(playerID);
      const { level, xp, points } = g.applyXP(p.driver_level, p.driver_xp, def.xp);
      const levelled = level > p.driver_level;
      p.cash += def.cash;
      p.driver_level = level;
      p.driver_xp = xp;
      p.unspent_points += points;

      const drop = g.rollDrop(newPCG(randomUint64(), randomUint64()), def.drop_chance, def.drop_quality);
      const item = drop && itemView(this.insertItem(playerID, drop, "job"));
      return {
        job: def.name, cash: def.cash, xp: def.xp,
        ...(levelled ? { leveled_to: level, stat_points_awarded: points } : {}),
        ...(item ? { drop: item } : {}),
        total_cash: p.cash, driver_level: level, driver_xp: xp, driver_xp_to_next: g.xpToNext(level),
      };
    });
  }

  rushJob(playerID: string) {
    const row = this.jobRow(playerID) ?? fail("no_job");
    const remaining = row.completes_at * 1000 - this.now();
    if (remaining <= 0) fail("invalid");
    const spent = g.rushCost(remaining);
    const p = this.getPlayer(playerID);
    if (p.rubies < spent) fail("insufficient");
    p.rubies -= spent;
    row.completes_at = this.unix();
    return { active: this.activeJob(playerID), spent };
  }

  // --- racing ---

  /** Someone just above on the ladder if there is anyone, then just below, then anybody. */
  private findOpponent(p: PlayerRow): PlayerRow {
    const others = this.db.players.filter((o) => o.id !== p.id);
    const lo = Math.max(1, p.ladder_rank - g.LADDER_BAND);
    const above = others.filter((o) => o.ladder_rank >= lo && o.ladder_rank < p.ladder_rank);
    const below = others.filter((o) => o.ladder_rank > p.ladder_rank && o.ladder_rank <= p.ladder_rank + g.LADDER_BAND);
    const pool = [above, below, others].find((list) => list.length > 0) ?? fail("no_opponent");
    return pickAny(pool);
  }

  private opponentView(op: PlayerRow) {
    const { build, equipped } = this.buildFor(op);
    const top: Rarity[] = ["epic", "legendary"];
    const notable = equipped.filter((i) => top.includes(i.rarity)).map((i) => i.name);
    return {
      player_id: op.id, name: op.display_name, ladder_rank: op.ladder_rank, driver_level: op.driver_level,
      is_bot: op.is_bot, chassis_id: op.chassis_id, chassis_name: g.chassisByID(op.chassis_id)?.name ?? "",
      livery_id: op.livery_id, rating: g.round2(g.overallRating(build)), build,
      ...(notable.length ? { notable_items: notable } : {}),
    };
  }

  nextOpponent = (p: PlayerRow) => this.opponentView(this.findOpponent(p));

  private applyDailyReset(p: PlayerRow) {
    if (this.now() < p.races_reset_at * 1000) return;
    p.free_races = g.FREE_RACES_PER_DAY;
    p.extra_races_used = 0;
    p.races_reset_at = g.nextDailyReset(this.now()) / 1000;
  }

  /** The whole race. The client sends nothing but "go" and gets a finished record back. */
  runRace(playerID: string) {
    return this.tx(() => {
      const p = this.getPlayer(playerID);
      this.applyDailyReset(p);

      let spent = 0;
      if (p.free_races > 0) {
        p.free_races--;
      } else if (p.extra_races_used >= g.MAX_EXTRA_RACES || p.rubies < g.EXTRA_RACE_RUBIES) {
        fail("no_races");
      } else {
        spent = g.EXTRA_RACE_RUBIES;
        p.rubies -= spent;
        p.extra_races_used++;
      }

      const opponent = this.findOpponent(p);
      const opView = this.opponentView(opponent);
      const { build } = this.buildFor(p);

      const seed = randomUint64();
      const replay = g.simulateRace(g.pickTrack(seed), build, opView.build, seed);
      const won = replay.challenger_won;

      const reward = g.raceReward(won, opponent.ladder_rank, p.driver_level);
      const { level, xp, points } = g.applyXP(p.driver_level, p.driver_xp, reward.xp);
      const levelled = level > p.driver_level;

      // Beat someone above you and take their place; everyone between moves down one.
      const rankBefore = p.ladder_rank;
      const target = opponent.ladder_rank;
      if (won && target < rankBefore) {
        for (const o of this.db.players) if (o.ladder_rank >= target && o.ladder_rank < rankBefore) o.ladder_rank++;
        p.ladder_rank = target;
      }

      p.cash += reward.cash;
      p.driver_level = level;
      p.driver_xp = xp;
      p.unspent_points += points;
      if (won) p.wins++;
      else p.losses++;

      // Better rivals drop better items.
      const quality = g.clamp01((opView.rating - 95) / 110);
      const rolled = g.rollDrop(newPCG(seed ^ 0xd1b54a32d192ed03n, randomUint64()), won ? 0.13 : 0.05, quality);
      const item = rolled && itemView(this.insertItem(playerID, rolled, "race"));

      const race: RaceRow = {
        id: randomID(), challenger_id: playerID, opponent_name: opponent.display_name, cash: reward.cash,
        xp: reward.xp, rank_before: rankBefore, rank_after: p.ladder_rank, drop_item_id: item ? item.item_id : null,
        replay, created_at: this.unix(),
      };
      this.db.races.push(race);

      return {
        race_id: race.id, opponent: opView, replay, won, reward, rank_before: rankBefore, rank_after: p.ladder_rank,
        ...(item ? { drop: item } : {}),
        ...(levelled ? { leveled_to: level, stat_points_awarded: points } : {}),
        ...(spent ? { rubies_spent: spent } : {}),
        free_races_left: p.free_races, player: playerView(p), your_rating: g.round2(g.overallRating(build)),
      };
    });
  }

  raceHistory(playerID: string, limit: number) {
    if (limit <= 0 || limit > 50) limit = 20;
    return this.db.races
      .filter((r) => r.challenger_id === playerID)
      .slice(-limit)
      .reverse()
      .map((r) => ({
        race_id: r.id, opponent: r.opponent_name, track_id: r.replay.track_id, track_name: r.replay.track_name,
        won: r.replay.challenger_won, margin: r.replay.margin, cash: r.cash, xp: r.xp,
        rank_before: r.rank_before, rank_after: r.rank_after,
        ...(r.drop_item_id ? { drop_item: g.itemByID(r.drop_item_id)?.name } : {}),
        at: iso(r.created_at),
      }));
  }

  replay = (playerID: string, raceID: string): g.RaceResult =>
    (this.db.races.find((r) => r.id === raceID && r.challenger_id === playerID) ?? fail("not_found")).replay;

  // --- ladder ---

  ladder(viewerID: string, from: number, limit: number) {
    if (limit <= 0 || limit > 100) limit = 50;
    from = Math.max(1, from);
    return this.db.players
      .filter((p) => p.ladder_rank >= from)
      .sort((a, b) => a.ladder_rank - b.ladder_rank)
      .slice(0, limit)
      .map((p) => ({
        rank: p.ladder_rank, player_id: p.id, name: p.display_name, driver_level: p.driver_level, is_bot: p.is_bot,
        chassis_name: g.chassisByID(p.chassis_id)?.name ?? "", livery_id: p.livery_id,
        rating: g.round2(g.overallRating(this.buildFor(p).build)), wins: p.wins, losses: p.losses,
        is_you: p.id === viewerID,
      }));
  }

  ladderAround = (p: PlayerRow, span: number) => this.ladder(p.id, p.ladder_rank - Math.trunc(span / 2), span);

  // --- K's Office ---

  private dayKey = () => new Date(this.now()).toISOString().slice(0, 10);

  private stock = (p: PlayerRow) => g.rollShop(shopSeed(p.id, this.dayKey()), g.clamp01(p.driver_level / 40));

  shop(p: PlayerRow) {
    const day = this.dayKey();
    const sold = new Set(
      this.db.shopPurchases.filter((s) => s.player_id === p.id && s.day_key === day).map((s) => s.offer_id),
    );
    return {
      day_key: day,
      offers: this.stock(p).map((o) => ({ ...o, sold_out: sold.has(o.offer_id) })),
      ruby_packs: RUBY_PACKS,
      cash: p.cash,
      rubies: p.rubies,
    };
  }

  /** The price comes from the server's own roll of today's stock, never from the request. */
  buyOffer(playerID: string, offerID: string) {
    return this.tx(() => {
      const p = this.getPlayer(playerID);
      const offer = this.stock(p).find((o) => o.offer_id === offerID) ?? fail("not_found");
      if (this.db.shopPurchases.some((s) => s.player_id === playerID && s.offer_id === offerID)) fail("offer_taken");
      if (offer.price_rubies) {
        if (p.rubies < offer.price_rubies) fail("insufficient");
        p.rubies -= offer.price_rubies;
      } else {
        const price = offer.price_cash ?? 0;
        if (p.cash < price) fail("insufficient");
        p.cash -= price;
      }
      this.db.shopPurchases.push({ player_id: playerID, offer_id: offerID, day_key: this.dayKey() });
      const item = itemView(this.insertItem(playerID, { item_id: offer.item_id, quality: offer.quality }, "shop"));
      return { item, player: p };
    });
  }

  grantRubies(playerID: string, packID: string, receipt: string) {
    const pack = RUBY_PACKS.find((r) => r.id === packID) ?? fail("invalid");
    if (this.db.receipts.includes(receipt)) fail("already_owned");
    this.db.receipts.push(receipt);
    const p = this.getPlayer(playerID);
    const granted = pack.rubies + pack.bonus;
    p.rubies += granted;
    return { player: p, granted };
  }
}

/** FNV-1a over player, a zero byte and the day. */
export function shopSeed(playerID: string, dayKey: string): bigint {
  let h = 0xcbf29ce484222325n;
  for (const b of new TextEncoder().encode(`${playerID}\0${dayKey}`)) {
    h = BigInt.asUintN(64, (h ^ BigInt(b)) * 0x100000001b3n);
  }
  return h;
}

// --- rivals ---

const HANDLE_PREFIXES = [
  "Night", "Ghost", "Blind", "Drift", "Gutter", "Shadow", "Silent", "Iron", "White", "Red", "Blue", "Storm",
  "Mountain", "Valley", "Summit", "Midnight", "Frost", "Ash", "Steel", "Thunder", "Quiet", "Lone", "Crimson",
  "Jade", "Neon", "Rust",
];
const HANDLE_SUFFIXES = [
  "Comet", "Fox", "Hawk", "Lizard", "Panther", "Runner", "Dancer", "Sniper", "Rider", "Blade", "Wolf", "Serpent",
  "Falcon", "Tiger", "Crow", "Moth", "Viper", "Bull", "Deer", "Heron", "Koi", "Oni", "Tanuki", "Kite", "Hornet",
];
const TEAM_NAMES = [
  "Speed Stars", "Night Kids", "Emperor", "Red Suns", "Seven Star Leaf", "Impact Blue", "Purple Shadow",
  "Lan Evo Squad", "Todo School", "Sidewinder", "Katagiri Racing", "Northern Alliance",
];

function botName(rng: Rand): string {
  const name = HANDLE_PREFIXES[rng.intN(HANDLE_PREFIXES.length)] + HANDLE_SUFFIXES[rng.intN(HANDLE_SUFFIXES.length)];
  return rng.float64() < 0.45 ? `${TEAM_NAMES[rng.intN(TEAM_NAMES.length)]} ${name}` : name;
}

function botTiers(rng: Rand, strength: number): UpgradeTiers {
  const pick = () =>
    Math.min(g.MAX_TIER, Math.max(0, Math.trunc(strength * g.MAX_TIER + rng.normFloat64() * 0.6 + 0.5)));
  return { engine: pick(), turbo: pick(), tires: pick(), suspension: pick(), weight: pick() };
}

function botStats(rng: Rand, level: number): DriverStats {
  const stats = g.driverStats(g.STARTING_STAT);
  const favoured = rng.intN(g.STAT_NAMES.length);
  for (let i = 0; i < g.totalStatPoints(level); i++) {
    let idx = rng.intN(g.STAT_NAMES.length);
    if (rng.float64() < 0.35) idx = favoured;
    stats[g.STAT_NAMES[idx]]++;
  }
  return stats;
}

function botChassis(rng: Rand, strength: number): string {
  if (strength < 0.25) return g.STARTER_CHASSIS;
  return CHASSIS[rng.intN(Math.min(CHASSIS.length, Math.trunc(strength * CHASSIS.length) + 1))].id;
}

function botItems(rng: Rand, strength: number): Drop[] {
  let n = Math.trunc(strength * 5);
  if (n === 0 && rng.float64() < strength * 2) n = 1;
  const used = new Set<string>();
  const out: Drop[] = [];
  for (let i = 0; i < n; i++) {
    const drop = g.rollDrop(rng, 1, g.clamp01(strength * 1.15 - 0.1));
    const slot = drop && g.itemByID(drop.item_id)?.slot;
    if (!drop || !slot || used.has(slot)) continue;
    used.add(slot);
    out.push(drop);
  }
  return out;
}
