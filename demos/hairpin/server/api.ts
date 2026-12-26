// Port of server/internal/api: the same paths, request checks, response
// shapes, status codes and error codes, answering a fetch-style request.
import { CHASSIS, ITEMS, JOBS, LIVERIES, RUBY_PACKS, TRACKS } from "./content.ts";
import * as g from "./game.ts";
import { randomID } from "./rng.ts";
import { GameError, playerView, type ErrorKind, type PlayerRow, type Store } from "./store.ts";

export interface Reply {
  status: number;
  body: string;
}

class HttpError extends Error {
  readonly status: number;
  readonly code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const ERRORS: Record<ErrorKind, [number, string, string]> = {
  not_found: [404, "not_found", "not found"],
  insufficient: [402, "insufficient_funds", "you cannot afford that"],
  invalid: [400, "invalid", "invalid request"],
  job_active: [409, "job_active", "a job is already running"],
  job_not_done: [409, "job_not_done", "that job is not finished yet"],
  no_job: [409, "no_job", "no job is running"],
  no_races: [409, "no_races", "no races left today"],
  max_tier: [409, "max_tier", "already fully upgraded"],
  no_opponent: [409, "no_opponent", "nobody to race"],
  already_owned: [409, "already_owned", "already owned"],
  offer_taken: [409, "offer_taken", "you already bought that"],
};

/** Seeds are 64-bit. Write them as plain JSON integers, the way Go does. */
const toJSON = (v: unknown) =>
  JSON.stringify(v, (_k, x) => (typeof x === "bigint" ? `u64:${x}` : x)).replace(/"u64:(\d+)"/g, "$1");

type Fields = Record<string, "string" | "int">;

/** Reads a request body. Unknown fields and wrong types are refused, so "cash": 999999 is a 400. */
function decode<F extends Fields>(raw: string, fields: F): { [K in keyof F]: F[K] extends "int" ? number : string } {
  const bad = (message: string): never => {
    throw new HttpError(400, "bad_body", message);
  };
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    bad(raw ? "invalid JSON" : "EOF");
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) bad("json: cannot unmarshal body into object");
  const given = body as Record<string, unknown>;
  const out: Record<string, string | number> = {};
  for (const key of Object.keys(given)) if (!(key in fields)) bad(`json: unknown field "${key}"`);
  for (const [key, type] of Object.entries(fields)) {
    const v = given[key] ?? (type === "int" ? 0 : "");
    if (type === "int" ? !Number.isInteger(v) : typeof v !== "string") bad(`json: wrong type for field "${key}"`);
    out[key] = v as string | number;
  }
  return out as never;
}

export interface ServerOptions {
  devIAP?: boolean;
  /** Token bucket over changing requests: refill per second, and size. */
  ratePerSec?: number;
  rateBurst?: number;
}

export class Server {
  private readonly store: Store;
  private readonly devIAP: boolean;
  private readonly rate: number;
  private readonly burst: number;
  private readonly buckets = new Map<string, { tokens: number; last: number }>();
  // The Go server signs its tokens with HMAC. There is nobody to keep a secret
  // from inside one page, so here a token is a random string in a table.
  private readonly sessions = new Map<string, string>();

  constructor(store: Store, opts: ServerOptions = {}) {
    this.store = store;
    this.devIAP = opts.devIAP ?? true;
    this.rate = opts.ratePerSec ?? 5;
    this.burst = opts.rateBurst ?? 20;
  }

  handle(method: string, url: string, token: string, body: string): Reply {
    try {
      return { status: 200, body: toJSON(this.route(method, new URL(url, "http://hairpin.invalid"), token, body)) };
    } catch (err) {
      if (err instanceof GameError) {
        const [status, error, message] = ERRORS[err.kind];
        return { status, body: toJSON({ error, message }) };
      }
      if (err instanceof HttpError) {
        return { status: err.status, body: toJSON({ error: err.code, message: err.message }) };
      }
      return { status: 500, body: toJSON({ error: "internal", message: "something went wrong" }) };
    }
  }

  allow(playerID: string): boolean {
    const now = this.store.now();
    const b = this.buckets.get(playerID);
    if (!b) {
      this.buckets.set(playerID, { tokens: this.burst - 1, last: now });
      return true;
    }
    b.tokens = Math.min(this.burst, b.tokens + ((now - b.last) / 1000) * this.rate);
    b.last = now;
    if (b.tokens < 1) return false;
    b.tokens--;
    return true;
  }

  private serverTime = () => new Date(this.store.now()).toISOString();

  private withBuild(p: PlayerRow) {
    const { build, equipped } = this.store.buildFor(p);
    return { player: playerView(p), build, rating: g.overallRating(build), equipped };
  }

  private route(method: string, url: URL, token: string, raw: string): unknown {
    const s = this.store;
    const path = url.pathname;
    const endpoint = `${method} ${path}`;

    if (endpoint === "GET /health") return { ok: true, time: this.serverTime() };
    if (endpoint === "GET /v1/content") return this.content();
    if (endpoint === "POST /v1/auth/device") {
      const { device_id } = decode(raw, { device_id: "string" });
      if (device_id.length < 16 || device_id.length > 256) {
        throw new HttpError(400, "bad_device_id", "device_id must be 16-256 chars");
      }
      const { player, created } = s.ensurePlayer(device_id);
      const fresh = `v1.${randomID()}.${randomID()}`;
      this.sessions.set(fresh, player.id);
      return { token: fresh, player: playerView(player), created };
    }

    const known = ROUTES.has(endpoint) || (method === "GET" && path.startsWith("/v1/race/replay/"));
    if (!known) throw new HttpError(404, "not_found", "404 page not found");

    // Everything below needs a session.
    if (!token) throw new HttpError(401, "missing_token", "no bearer token");
    const pid = this.sessions.get(token);
    if (!pid) throw new HttpError(401, "bad_token", "invalid token signature");
    if (method !== "GET" && !this.allow(pid)) throw new HttpError(429, "rate_limited", "slow down");
    const p = s.getPlayer(pid);

    const query = (key: string, def: number) => {
      const v = url.searchParams.get(key) ?? "";
      return /^[+-]?\d+$/.test(v) ? Number(v) : def;
    };

    switch (endpoint) {
      case "GET /v1/state": {
        const base = this.withBuild(p);
        return {
          ...base,
          inventory: s.inventory(pid),
          active_job: s.activeJob(pid),
          job_board: s.jobBoard(p),
          garage: s.garageOptions(p, base.build),
          ladder: s.ladderAround(p, 21),
          liveries: s.liveries(p),
          server_time: this.serverTime(),
        };
      }
      case "GET /v1/me":
        return { ...this.withBuild(p), server_time: this.serverTime() };
      case "POST /v1/me/name": {
        const name = decode(raw, { name: "string" }).name.trim();
        // len() in Go counts bytes, so accented letters count twice.
        const bytes = new TextEncoder().encode(name).length;
        if (bytes < 3 || bytes > 20) throw new HttpError(400, "bad_name", "name must be 3-20 characters");
        s.setDisplayName(pid, name);
        return playerView(p);
      }

      case "GET /v1/jobs":
        return { board: s.jobBoard(p), active: s.activeJob(pid), server_time: this.serverTime() };
      case "POST /v1/jobs/start":
        return { active: s.startJob(pid, decode(raw, { job_id: "string" }).job_id), server_time: this.serverTime() };
      case "POST /v1/jobs/claim":
        return s.claimJob(pid);
      case "POST /v1/jobs/rush": {
        const { active, spent } = s.rushJob(pid);
        return { active, rubies_spent: spent };
      }

      case "GET /v1/garage": {
        const base = this.withBuild(p);
        return { ...base, chassis: g.chassisByID(p.chassis_id), upgrades: s.garageOptions(p, base.build) };
      }
      case "POST /v1/garage/upgrade": {
        const { player, paid } = s.buyUpgrade(pid, decode(raw, { category: "string" }).category);
        const { equipped: _e, ...base } = this.withBuild(player);
        return { ...base, paid, upgrades: s.garageOptions(player, base.build) };
      }
      case "POST /v1/driver/allocate": {
        const { stat, points } = decode(raw, { stat: "string", points: "int" });
        const { equipped: _e, ...base } = this.withBuild(s.allocateStat(pid, stat, points || 1));
        return base;
      }

      case "GET /v1/inventory":
        return { items: s.inventory(pid), slots: g.SLOTS };
      case "POST /v1/inventory/equip":
        s.equip(pid, decode(raw, { item_id: "int" }).item_id);
        return { ...this.withBuild(p), items: s.inventory(pid) };
      case "POST /v1/inventory/unequip":
        s.unequip(pid, decode(raw, { item_id: "int" }).item_id);
        return { ...this.withBuild(p), items: s.inventory(pid) };
      case "POST /v1/inventory/sell": {
        const got = s.sell(pid, decode(raw, { item_id: "int" }).item_id);
        return { cash_received: got, player: playerView(p), items: s.inventory(pid) };
      }

      case "GET /v1/race/opponent":
        return {
          opponent: s.nextOpponent(p),
          your_rating: g.overallRating(s.buildFor(p).build),
          free_races: p.free_races,
          extra_cost: g.EXTRA_RACE_RUBIES,
        };
      case "POST /v1/race/start":
        return s.runRace(pid);
      case "GET /v1/race/history":
        return { races: s.raceHistory(pid, query("limit", 20)) };

      case "GET /v1/ladder": {
        const entries = url.searchParams.get("around") === "me"
          ? s.ladderAround(p, query("limit", 21))
          : s.ladder(pid, query("from", 1), query("limit", 50));
        return { entries, your_rank: p.ladder_rank };
      }

      case "GET /v1/shop":
        return s.shop(p);
      case "POST /v1/shop/buy": {
        const { item, player } = s.buyOffer(pid, decode(raw, { offer_id: "string" }).offer_id);
        return { item, player: playerView(player), shop: s.shop(player) };
      }
      case "GET /v1/liveries":
        return { liveries: s.liveries(p), equipped: p.livery_id };
      case "POST /v1/liveries/buy": {
        const player = s.buyLivery(pid, decode(raw, { livery_id: "string" }).livery_id);
        return { player: playerView(player), liveries: s.liveries(player) };
      }
      case "POST /v1/liveries/equip":
        s.equipLivery(pid, decode(raw, { livery_id: "string" }).livery_id);
        return { player: playerView(p) };
      case "POST /v1/store/purchase": {
        const { pack_id, receipt } = decode(raw, { pack_id: "string", receipt: "string" });
        if (!this.devIAP) throw new HttpError(501, "iap_unverified", "store receipt validation is not implemented yet");
        if (receipt.length < 8) throw new HttpError(400, "bad_receipt", "receipt required");
        const { player, granted } = s.grantRubies(pid, pack_id, receipt);
        return { player: playerView(player), rubies_granted: granted, dev_mode: true };
      }
    }
    return s.replay(pid, decodeURIComponent(path.slice("/v1/race/replay/".length)));
  }

  private content() {
    return {
      chassis: CHASSIS,
      // The Go server sends 0 here too: it only fills durations in on the job board.
      jobs: JOBS.map(({ seconds: _s, drop_quality: _q, ...j }) => ({ ...j, duration_seconds: 0 })),
      items: ITEMS, liveries: LIVERIES, tracks: TRACKS, ruby_packs: RUBY_PACKS, slots: g.SLOTS,
      stat_names: g.STAT_NAMES, categories: g.CATEGORIES, max_tier: g.MAX_TIER,
      free_races: g.FREE_RACES_PER_DAY, extra_cost: g.EXTRA_RACE_RUBIES,
    };
  }
}

const ROUTES = new Set([
  "GET /v1/state", "GET /v1/me", "POST /v1/me/name",
  "GET /v1/jobs", "POST /v1/jobs/start", "POST /v1/jobs/claim", "POST /v1/jobs/rush",
  "GET /v1/garage", "POST /v1/garage/upgrade", "POST /v1/driver/allocate",
  "GET /v1/inventory", "POST /v1/inventory/equip", "POST /v1/inventory/unequip", "POST /v1/inventory/sell",
  "GET /v1/race/opponent", "POST /v1/race/start", "GET /v1/race/history",
  "GET /v1/ladder", "GET /v1/shop", "POST /v1/shop/buy",
  "GET /v1/liveries", "POST /v1/liveries/buy", "POST /v1/liveries/equip", "POST /v1/store/purchase",
]);
