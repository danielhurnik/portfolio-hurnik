// The pure rules, ported from server/internal/game: stats, rating, race
// simulation, progression, drops and shop stock. No state lives here.
import { CHASSIS, ITEMS, SEGMENT_WEIGHTS, TRACKS, UPGRADES } from "./content.ts";
import { newPCG, type Rand } from "./rng.ts";
import type {
  Build, CarStats, Drivetrain, Drop, DriverStats, EquipBonus, Item, Rarity, Segment, SegmentKind, StatName, Track,
  UpgradeCategory, UpgradeTiers,
} from "./types.ts";

export const MAX_TIER = 5;
export const CATEGORIES: UpgradeCategory[] = ["engine", "turbo", "tires", "suspension", "weight"];
export const STAT_NAMES: StatName[] = ["bravery", "intelligence", "reflexes", "consistency", "stamina"];
export const SLOTS = ["head", "hands", "feet", "suit", "mind", "charm", "car"];
export const RARITIES: Rarity[] = ["common", "uncommon", "rare", "epic", "legendary"];
export const STARTER_CHASSIS = "ae_coupe";
export const STARTER_LIVERY = "panda";

// --- number helpers that behave like the Go ones ---

/** math.Round: halves go away from zero, not towards +infinity. */
export const goRound = (v: number) => (v < 0 ? -Math.round(-v) : Math.round(v));
const round1 = (v: number) => goRound(v * 10) / 10;
const round3 = (v: number) => goRound(v * 1000) / 1000;
export const round2 = (v: number) => Math.trunc(v * 100 + (v < 0 ? -0.5 : 0.5)) / 100;
const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);
export const clamp01 = (v: number) => clamp(v, 0, 1);

// --- stats ---

export const REFERENCE = { powerToWt: 138, grip: 50, handling: 72, braking: 58, driver: 12 };

export const driverStats = (v: number): DriverStats => ({
  bravery: v, intelligence: v, reflexes: v, consistency: v, stamina: v,
});

export function addStats(a: DriverStats, b: DriverStats): DriverStats {
  const out = { ...a };
  for (const k of STAT_NAMES) out[k] += b[k];
  return out;
}

export const noBonus = (): EquipBonus => ({
  driver: driverStats(0), power: 0, grip: 0, handling: 0, braking: 0, weight_kg: 0,
});

const clampTier = (t: number) => clamp(t, 0, MAX_TIER);

export const chassisByID = (id: string) => CHASSIS.find((c) => c.id === id);
export const itemByID = (id: string) => ITEMS.find((i) => i.id === id);

/** Folds chassis, upgrade tiers and equipment into race-ready stats. Never stored. */
export function computeCar(chassisID: string, tiers: UpgradeTiers, eq: EquipBonus): CarStats {
  const ch = chassisByID(chassisID) ?? CHASSIS[0];
  const engine = clampTier(tiers.engine), turbo = clampTier(tiers.turbo), tires = clampTier(tiers.tires);
  const susp = clampTier(tiers.suspension), wt = clampTier(tiers.weight);

  const power = ch.power + UPGRADES.engine.power[engine] + UPGRADES.turbo.power[turbo] + eq.power;
  const weight = Math.max(500, ch.weight - UPGRADES.weight.weight_kg[wt] + eq.weight_kg);
  const grip = ch.grip + UPGRADES.tires.grip[tires] + UPGRADES.suspension.grip[susp] + eq.grip;
  const handling = ch.handling + UPGRADES.suspension.handling[susp] + eq.handling;
  const braking = ch.braking + UPGRADES.tires.braking[tires] + eq.braking;

  return {
    power: round1(power),
    weight: round1(weight),
    power_to_wt: round1((power / weight) * 1000),
    grip: round1(grip),
    handling: round1(handling),
    braking: round1(braking),
    drivetrain: ch.drivetrain,
    turbo_lag: UPGRADES.turbo.lag[turbo],
  };
}

export function itemBonus(def: Item, quality: number): EquipBonus {
  const q = quality <= 0 ? 1 : quality;
  const scale = (v = 0) => goRound(v * q * 10) / 10;
  const driver = driverStats(0);
  for (const k of STAT_NAMES) driver[k] = scale(def.driver[k]);
  return {
    driver, power: scale(def.power), grip: scale(def.grip), handling: scale(def.handling),
    braking: scale(def.braking), weight_kg: scale(def.weight_kg),
  };
}

export function sumBonuses(list: EquipBonus[]): EquipBonus {
  const out = noBonus();
  for (const b of list) {
    out.driver = addStats(out.driver, b.driver);
    out.power += b.power;
    out.grip += b.grip;
    out.handling += b.handling;
    out.braking += b.braking;
    out.weight_kg += b.weight_kg;
  }
  return out;
}

// --- race tuning: the same constants as race.go ---

const CAR_WEIGHT = 0.72;
const DRIVER_WEIGHT = 0.28;
const TIME_EXPONENT = 0.55;
const FORM_SIGMA = 0.047;
const FORM_MOMENTUM = 0.82;
const SEGMENT_SIGMA = 0.03;
const MISTAKE_BASE_PROB = 0.09;
const MISTAKE_COST_MIN = 0.08;
const MISTAKE_COST_MAX = 0.26;
const TURBO_LAG_PENALTY = 1;

const DRIVETRAIN_MOD: Record<Drivetrain, Partial<Record<SegmentKind, number>>> = {
  AWD: { straight: 1.03, sweeper: 1.03, hairpin: 0.975, chicane: 0.975 },
  FF: { hairpin: 0.96, technical: 1.01, braking: 0.99 },
  MR: { technical: 1.03, chicane: 1.03, sweeper: 0.985 },
  FR: { hairpin: 1.025, straight: 0.995 },
};

/** Drivers short on stamina fade in the last part of the run. */
function staminaFactor(stamina: number, progress: number): number {
  if (progress <= 0.6) return 1;
  const deficit = clamp((REFERENCE.driver - stamina) / REFERENCE.driver, -0.5, 1);
  return 1 - ((progress - 0.6) / 0.4) * deficit * 0.06;
}

function segmentPerf(b: Build, seg: Segment, progress: number): number {
  const w = SEGMENT_WEIGHTS[seg.kind] ?? SEGMENT_WEIGHTS.technical;
  const car = w.power * (b.car.power_to_wt / REFERENCE.powerToWt) +
    w.grip * (b.car.grip / REFERENCE.grip) +
    w.handling * (b.car.handling / REFERENCE.handling) +
    w.braking * (b.car.braking / REFERENCE.braking);
  const drv = w.bravery * (b.driver.bravery / REFERENCE.driver) +
    w.intelligence * (b.driver.intelligence / REFERENCE.driver) +
    w.reflexes * (b.driver.reflexes / REFERENCE.driver) +
    w.consistency * (b.driver.consistency / REFERENCE.driver) +
    w.stamina * (b.driver.stamina / REFERENCE.driver);
  let perf = 100 * (CAR_WEIGHT * car + DRIVER_WEIGHT * drv);
  perf *= DRIVETRAIN_MOD[b.car.drivetrain]?.[seg.kind] ?? 1;
  perf *= staminaFactor(b.driver.stamina, progress);
  return Math.max(1, perf);
}

export function trackRating(b: Build, t: Track): number {
  let num = 0, den = 0;
  t.segments.forEach((seg, i) => {
    num += segmentPerf(b, seg, i / Math.max(1, t.segments.length - 1)) * seg.base_seconds;
    den += seg.base_seconds;
  });
  return den === 0 ? 0 : num / den;
}

export const overallRating = (b: Build) => TRACKS.reduce((sum, t) => sum + trackRating(b, t), 0) / TRACKS.length;

export interface SegmentResult {
  index: number;
  name: string;
  kind: SegmentKind;
  challenger_time: number;
  opponent_time: number;
  challenger_total: number;
  opponent_total: number;
  gap: number;
  challenger_mistake: boolean;
  opponent_mistake: boolean;
  note?: string;
}

export interface RaceResult {
  track_id: string;
  track_name: string;
  seed: bigint;
  segments: SegmentResult[];
  challenger_total: number;
  opponent_total: number;
  challenger_won: boolean;
  margin: number;
  challenger_rating: number;
  opponent_rating: number;
  lead_changes: number;
  upset: boolean;
}

/** One corner-by-corner run. A pure function of track, builds and seed. */
export function simulateRace(track: Track, challenger: Build, opponent: Build, seed: bigint): RaceResult {
  const rng = newPCG(seed, seed ^ 0x9e3779b97f4a7c15n);
  const n = track.segments.length;
  const challRating = goRound(trackRating(challenger, track) * 10) / 10;
  const oppRating = goRound(trackRating(opponent, track) * 10) / 10;
  const challForm = formSequence(rng, n);
  const oppForm = formSequence(rng, n);

  const segments: SegmentResult[] = [];
  let challTotal = 0, oppTotal = 0, lastLeader = 0, leadChanges = 0;

  track.segments.forEach((seg, i) => {
    const progress = i / Math.max(1, n - 1);
    // Every value is drawn whether it is needed or not, so the stream stays aligned.
    const challNoise = rng.normFloat64();
    const oppNoise = rng.normFloat64();
    const challMisRoll = rng.float64();
    const oppMisRoll = rng.float64();
    const challMisCost = rng.float64();
    const oppMisCost = rng.float64();

    const c = segmentTime(challenger, seg, progress, challForm[i], challNoise, challMisRoll, challMisCost);
    const o = segmentTime(opponent, seg, progress, oppForm[i], oppNoise, oppMisRoll, oppMisCost);
    challTotal += c.time;
    oppTotal += o.time;
    const gap = oppTotal - challTotal;

    const leader = gap > 0.01 ? 1 : gap < -0.01 ? -1 : 0;
    if (leader !== 0 && lastLeader !== 0 && leader !== lastLeader) leadChanges++;
    if (leader !== 0) lastLeader = leader;

    const note = segmentNote(seg, c.mistake, o.mistake, gap, i, n);
    segments.push({
      index: i, name: seg.name, kind: seg.kind,
      challenger_time: round3(c.time), opponent_time: round3(o.time),
      challenger_total: round3(challTotal), opponent_total: round3(oppTotal),
      gap: round3(gap),
      challenger_mistake: c.mistake, opponent_mistake: o.mistake,
      ...(note ? { note } : {}),
    });
  });

  const won = challTotal < oppTotal;
  return {
    track_id: track.id, track_name: track.name, seed, segments,
    challenger_total: round3(challTotal), opponent_total: round3(oppTotal),
    challenger_won: won, margin: round3(Math.abs(oppTotal - challTotal)),
    challenger_rating: challRating, opponent_rating: oppRating,
    lead_changes: leadChanges,
    upset: (won && challRating < oppRating) || (!won && oppRating < challRating),
  };
}

const formScale = new Map<number, number>();

/** Form drifts over a run as an AR(1) walk, rescaled so its total spread equals one constant draw. */
function formSequence(rng: Rand, n: number): number[] {
  if (n <= 0) return [];
  const rho = FORM_MOMENTUM;
  const root = Math.sqrt(1 - rho * rho);
  const out = [rng.normFloat64()];
  for (let i = 1; i < n; i++) out.push(rho * out[i - 1] + root * rng.normFloat64());

  let scale = formScale.get(n);
  if (scale === undefined) {
    let v = 0;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) v += Math.pow(rho, Math.abs(i - j));
    scale = (FORM_SIGMA * n) / Math.sqrt(v);
    formScale.set(n, scale);
  }
  return out.map((x) => x * scale);
}

function segmentTime(b: Build, seg: Segment, progress: number, form: number, noise: number, misRoll: number, misCost: number) {
  const base = seg.base_seconds * Math.pow(100 / segmentPerf(b, seg, progress), TIME_EXPONENT);
  const ref = REFERENCE.driver;
  const cons = clamp(ref / Math.max(b.driver.consistency, 1), 0.55, 1.8);
  const sigma = SEGMENT_SIGMA * (0.5 + seg.risk) * cons + b.car.turbo_lag * TURBO_LAG_PENALTY;
  const time = Math.max(base * (1 + form + noise * sigma), base * 0.55);

  const brave = clamp(1 + ((b.driver.bravery - ref) / ref) * 0.35, 0.6, 1.9);
  const smart = clamp(1 - ((b.driver.intelligence - ref) / ref) * 0.2, 0.5, 1.6);
  if (misRoll < MISTAKE_BASE_PROB * seg.risk * cons * brave * smart) {
    const cost = MISTAKE_COST_MIN + misCost * (MISTAKE_COST_MAX - MISTAKE_COST_MIN);
    return { time: time + seg.base_seconds * cost, mistake: true };
  }
  return { time, mistake: false };
}

// The race notes are the server's own strings, copied as they are.
const MISTAKE_YOU: Record<SegmentKind, string> = {
  braking: "Lockup under braking",
  hairpin: "Too much angle on entry",
  sweeper: "A wheel drops off the edge",
  chicane: "You clip the inside kerb",
  straight: "A missed shift",
  technical: "You run out of road",
};
const MISTAKE_RIVAL: Record<SegmentKind, string> = {
  braking: "locks a wheel",
  hairpin: "overshoots the apex",
  sweeper: "drops a wheel wide",
  chicane: "clatters the kerb",
  straight: "fluffs a shift",
  technical: "runs out of road",
};

function segmentNote(seg: Segment, mine: boolean, theirs: boolean, gap: number, i: number, n: number): string {
  if (mine && theirs) return `Both cars run wide \u2014 contact-close through ${seg.name}.`;
  if (mine) return `${MISTAKE_YOU[seg.kind]} \u2014 you lose time in ${seg.name}.`;
  if (theirs) return `Your rival ${MISTAKE_RIVAL[seg.kind]} in ${seg.name}.`;
  if (i === n - 1) return Math.abs(gap) < 0.15 ? "Side by side to the line." : "";
  if (Math.abs(gap) < 0.1) return `Dead even through ${seg.name}.`;
  if (Math.abs(gap) > 2.5) return gap > 0 ? "You're pulling clear." : "The gap ahead is opening up.";
  return "";
}

export const pickTrack = (seed: bigint): Track => TRACKS[Number(seed % BigInt(TRACKS.length))];
export const trackByID = (id: string) => TRACKS.find((t) => t.id === id);

// --- progression ---

export const STARTING_STAT = 10;
export const POINTS_PER_LEVEL = 3;
export const MAX_LEVEL = 60;
export const FREE_RACES_PER_DAY = 5;
export const EXTRA_RACE_RUBIES = 15;
export const MAX_EXTRA_RACES = 20;
export const LADDER_BAND = 6;

export function xpToNext(level: number): number {
  if (level >= MAX_LEVEL) return 0;
  return goRound(100 * Math.pow(Math.max(level, 1), 1.6));
}

export function applyXP(level: number, xp: number, gained: number) {
  level = Math.max(level, 1);
  xp += gained;
  let points = 0;
  while (level < MAX_LEVEL) {
    const need = xpToNext(level);
    if (xp < need) break;
    xp -= need;
    level++;
    points += POINTS_PER_LEVEL;
  }
  if (level >= MAX_LEVEL) xp = 0;
  return { level, xp, points };
}

export const totalStatPoints = (level: number) => (Math.max(level, 1) - 1) * POINTS_PER_LEVEL;

/** The next UTC midnight after t, both in milliseconds. */
export function nextDailyReset(t: number): number {
  const d = new Date(t);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1);
}

/** Rubies to finish a job now: about one per ten minutes left, at least one. */
export function rushCost(remainingMs: number): number {
  return remainingMs <= 0 ? 0 : Math.max(1, Math.ceil(remainingMs / 60000 / 10));
}

export function raceReward(won: boolean, opponentRank: number, driverLevel: number) {
  const prestige = 1 + 3 / Math.sqrt(Math.max(opponentRank, 1));
  const levelScale = Math.pow(Math.max(driverLevel, 1), 1.35);
  let cash = 120 * levelScale * prestige;
  let xp = 40 * levelScale;
  if (!won) {
    cash *= 0.3;
    xp *= 0.35;
  }
  return { cash: Math.trunc(cash), xp: Math.trunc(xp) };
}

// --- drops, prices and shop stock ---

export function rarityWeights(quality: number): Record<Rarity, number> {
  const q = clamp01(quality);
  return {
    common: 60 - 45 * q, uncommon: 28 - 8 * q, rare: 10 + 14 * q, epic: 1.8 + 14 * q, legendary: 0.2 + 3.3 * q,
  };
}

function rollRarity(rng: Rand, quality: number): Rarity {
  const weights = rarityWeights(quality);
  let total = 0;
  for (const r of RARITIES) total += weights[r];
  let x = rng.float64() * total;
  for (const r of RARITIES) {
    x -= weights[r];
    if (x <= 0) return r;
  }
  return "common";
}

export function rollDrop(rng: Rand, chance: number, quality: number): Drop | null {
  if (rng.float64() >= chance) return null;
  const rarity = rollRarity(rng, quality);
  const pool = ITEMS.filter((i) => i.rarity === rarity);
  if (pool.length === 0) return null;
  const pick = pool[rng.intN(pool.length)];
  const q = 0.88 + rng.float64() * 0.3;
  return { item_id: pick.id, quality: goRound(q * 100) / 100 };
}

export const sellValue = (def: Item, quality: number) => Math.trunc(Math.max(1, def.base_value * quality * 0.25));

export function shopPrice(def: Item, quality: number): number {
  const mult = def.rarity === "legendary" ? 4 : def.rarity === "epic" ? 3 : 2.2;
  return Math.trunc(def.base_value * quality * mult);
}

export interface ShopOffer {
  offer_id: string;
  item_id: string;
  name: string;
  slot: string;
  rarity: Rarity;
  flavour: string;
  quality: number;
  price_cash?: number;
  price_rubies?: number;
  sold_out: boolean;
}

const SHOP_STOCK = 6;

/** Today's stock for one player. The seed comes from the player and the day, never from the request. */
export function rollShop(seed: bigint, quality: number): ShopOffer[] {
  const rng = newPCG(seed, seed ^ 0xa5a5a5a5deadbeefn);
  const tradeable = ITEMS.filter((i) => i.tradeable);
  const offers: ShopOffer[] = [];
  const used = new Set<string>();

  for (let slot = 0; slot < SHOP_STOCK; slot++) {
    // The last two places are the premium shelf: rarer, and rubies only.
    const premium = slot >= SHOP_STOCK - 2;
    const q = premium ? clamp01(quality + 0.45) : quality;

    let pick: Item | undefined;
    for (let attempt = 0; attempt < 24 && !pick; attempt++) {
      const rarity = rollRarity(rng, q);
      const pool = tradeable.filter((i) => i.rarity === rarity && !used.has(i.id));
      if (pool.length > 0) pick = pool[rng.intN(pool.length)];
    }
    if (!pick) continue;
    used.add(pick.id);

    const itemQ = Math.trunc((0.9 + rng.float64() * 0.28) * 100) / 100;
    const price = shopPrice(pick, itemQ);
    offers.push({
      offer_id: shopOfferID(seed, slot),
      item_id: pick.id, name: pick.name, slot: pick.slot, rarity: pick.rarity, flavour: pick.flavour, quality: itemQ,
      ...(premium || pick.rarity === "legendary" ? { price_rubies: Math.trunc(price / 900) + 25 } : { price_cash: price }),
      sold_out: false,
    });
  }
  return offers;
}

const shopOfferID = (seed: bigint, slot: number) =>
  (seed ^ BigInt.asUintN(64, BigInt(slot + 1) * 0x9e3779b97f4a7c15n)).toString(16).padStart(16, "0");
