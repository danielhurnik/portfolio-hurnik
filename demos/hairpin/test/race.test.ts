// The checks from server/internal/game/race_test.go, run against the port.
import assert from "node:assert/strict";
import { test } from "node:test";
import { TRACKS } from "../server/content.ts";
import * as g from "../server/game.ts";
import { newPCG, zigguratTables } from "../server/rng.ts";
import type { Build, StatName } from "../server/types.ts";

const { REFERENCE: ref } = g;

/** A stock car with a perfectly average driver: rating 100. */
const reference = (m = 1): Build => ({
  car: {
    power: 0, weight: 0, power_to_wt: ref.powerToWt * m, grip: ref.grip * m, handling: ref.handling * m,
    braking: ref.braking * m, drivetrain: "FR", turbo_lag: 0,
  },
  driver: g.driverStats(ref.driver * m),
});

/** A build rated exactly (1 + pct) times the reference. */
function edge(pct: number): Build {
  const target = g.overallRating(reference()) * (1 + pct);
  let lo = 0.5, hi = 3;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (g.overallRating(reference(mid)) < target) lo = mid;
    else hi = mid;
  }
  const b = reference((lo + hi) / 2);
  assert.ok(Math.abs(g.overallRating(b) / g.overallRating(reference()) - (1 + pct)) < 1e-6);
  return b;
}

function winRate(fav: Build, dog: Build, runs: number): number {
  let wins = 0;
  for (let i = 0; i < runs; i++) {
    const seed = BigInt(i) * 2654435761n + 1n;
    if (g.simulateRace(g.pickTrack(BigInt(i)), fav, dog, seed).challenger_won) wins++;
  }
  return wins / runs;
}
const between = (v: number, lo: number, hi: number) => assert.ok(v >= lo && v <= hi, `${v} is outside ${lo}..${hi}`);

test("PCG matches Go's reference values for NewPCG(1, 2)", () => {
  const rng = newPCG(1n, 2n);
  const got = Array.from({ length: 3 }, () => rng.uint64().toString(16));
  assert.deepEqual(got, ["c4f5a58656eef510", "9dcec3ad077dec6c", "c8d04605312f8088"]);
});

test("the 32-bit arithmetic agrees with plain 128-bit arithmetic", () => {
  const u64 = (v: bigint) => BigInt.asUintN(64, v);
  let state = (0x746f756765n << 64n) | 120n;
  const rng = newPCG(0x746f756765n, 120n);
  for (let i = 0; i < 20_000; i++) {
    state = BigInt.asUintN(128, state * 0x2360ed051fc65da44385df649fccf645n + 0x5851f42d4c957f2d14057b7ef767814fn);
    let hi = state >> 64n;
    hi = u64((hi ^ (hi >> 32n)) * 0xda942042e4dd58b5n);
    hi = u64((hi ^ (hi >> 48n)) * (u64(state) | 1n));
    assert.equal(rng.uint64(), hi);
  }
});

test("ziggurat tables start like the ones in Go's normal.go", () => {
  const { KN, WN, FN } = zigguratTables;
  assert.deepEqual([...KN.slice(0, 5)], [0x76ad2212, 0x0, 0x600f1b53, 0x6ce447a6, 0x725b46a2]);
  assert.deepEqual([...WN.slice(0, 3)], [1.7290405e-9, 1.2680929e-10, 1.6897518e-10].map(Math.fround));
  assert.deepEqual([...FN.slice(0, 3)], [1, 0.9635997, 0.9362827].map(Math.fround));
});

test("normal draws have mean 0 and spread 1", () => {
  const rng = newPCG(7n, 11n);
  let sum = 0, sq = 0;
  const n = 1_000_000;
  for (let i = 0; i < n; i++) {
    const x = rng.normFloat64();
    sum += x;
    sq += x * x;
  }
  between(sum / n, -0.005, 0.005);
  between(sq / n, 0.99, 1.01);
});

test("rating is about 100 for the reference, monotonic and nearly linear", () => {
  const base = g.overallRating(reference());
  between(base, 98.5, 101.5);
  let prev = base;
  for (const m of [1.05, 1.2, 1.5, 2]) {
    const got = g.overallRating(reference(m));
    assert.ok(got > prev);
    assert.ok(Math.abs(got - base * m) / (base * m) <= 0.01);
    prev = got;
  }
});

test("a favourite with +5% rating wins about 65% of 200,000 races", (t) => {
  const rate = winRate(edge(0.05), reference(), 200_000);
  t.diagnostic(`${(rate * 100).toFixed(2)}%`);
  between(rate, 0.62, 0.68);
});

test("an even match is a coin flip", () => between(winRate(reference(), reference(), 200_000), 0.485, 0.515));

test("a +35% advantage is strong but not certain", () => between(winRate(edge(0.35), reference(), 100_000), 0.95, 0.9995));

test("the underdog keeps a chance at -15%", () => assert.ok(winRate(reference(), edge(0.15), 100_000) >= 0.08));

test("the calibration curve matches the table in the Hairpin README", (t) => {
  const table = [[0, 49.9], [0.02, 56.4], [0.05, 65.3], [0.1, 78.0], [0.15, 87.3], [0.25, 96.5], [0.5, 99.9]];
  for (const [pct, want] of table) {
    const got = winRate(edge(pct), reference(), 200_000) * 100;
    t.diagnostic(`+${pct * 100}%: ${got.toFixed(2)}% (README ${want}%)`);
    between(got, want - 0.5, want + 0.5);
  }
});

test("a replay is deterministic", () => {
  for (const tr of TRACKS) {
    assert.deepEqual(
      g.simulateRace(tr, reference(1.1), reference(), 12345n),
      g.simulateRace(tr, reference(1.1), reference(), 12345n),
    );
  }
});

test("different seeds give different races", () => {
  const seen = new Set<number>();
  for (let s = 0n; s < 50n; s++) seen.add(g.simulateRace(TRACKS[0], reference(1.1), reference(), s).challenger_total);
  assert.ok(seen.size >= 45);
});

test("segment times add up to the totals", () => {
  const r = g.simulateRace(TRACKS[0], reference(1.1), reference(), 99n);
  const sum = (k: "challenger_time" | "opponent_time") => r.segments.reduce((a, s) => a + s[k], 0);
  assert.ok(Math.abs(sum("challenger_time") - r.challenger_total) <= 0.01);
  assert.ok(Math.abs(sum("opponent_time") - r.opponent_total) <= 0.01);
  assert.equal(r.segments[r.segments.length - 1].gap > 0, r.challenger_won);
});

test("mistakes happen at a sane rate", () => {
  let mistakes = 0, segs = 0;
  for (let i = 0n; i < 20_000n; i++) {
    for (const s of g.simulateRace(TRACKS[0], reference(), reference(), i).segments) {
      segs++;
      if (s.challenger_mistake) mistakes++;
    }
  }
  between(mistakes / segs, 0.01, 0.08);
});

test("consistency narrows the spread", () => {
  const spread = (consistency: number) => {
    const b = reference();
    b.driver["consistency" as StatName] = consistency;
    let sum = 0, sq = 0;
    const n = 30_000;
    for (let i = 0; i < n; i++) {
      const t = g.simulateRace(TRACKS[0], b, b, BigInt(i)).challenger_total;
      sum += t;
      sq += t * t;
    }
    return Math.sqrt(sq / n - (sum / n) ** 2);
  };
  assert.ok(spread(30) < spread(4));
});

test("more than half of close races change lead", (t) => {
  const fav = edge(0.03), dog = reference();
  let close = 0, changed = 0;
  for (let i = 0; i < 20_000; i++) {
    const r = g.simulateRace(g.pickTrack(BigInt(i)), fav, dog, BigInt(i) * 2654435761n + 1n);
    if (r.margin > 3) continue;
    close++;
    if (r.lead_changes > 0) changed++;
  }
  t.diagnostic(`${((changed / close) * 100).toFixed(1)}% (README 59%)`);
  assert.ok(changed / close >= 0.5);
});

test("legendaries drop at 1 to 10% at top quality, and the named ones all appear", () => {
  const rng = newPCG(1n, 2n);
  const seen = new Map<string, number>();
  for (let i = 0; i < 200_000; i++) {
    const d = g.rollDrop(rng, 1, 1);
    if (d && g.itemByID(d.item_id)?.rarity === "legendary") seen.set(d.item_id, (seen.get(d.item_id) ?? 0) + 1);
  }
  for (const id of ["keiichi_gloves", "takumi_brakes", "ryosuke_knowledge"]) assert.ok(seen.has(id), id);
  between([...seen.values()].reduce((a, b) => a + b, 0) / 200_000, 0.01, 0.1);
});
