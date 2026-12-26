// The checks from server/internal/api/loop_test.go, run against the port.
import assert from "node:assert/strict";
import { test } from "node:test";
import { Server, type ServerOptions } from "../server/api.ts";
import { FREE_RACES_PER_DAY } from "../server/game.ts";
import { STARTING_CASH, STARTING_RUBIES, Store } from "../server/store.ts";

const DAY = 24 * 3600 * 1000;

function harness(bots: number, opts: ServerOptions = { ratePerSec: 1e6, rateBurst: 1e6 }, timeScale = 1) {
  let now = Date.UTC(2026, 2, 1, 12);
  const store = new Store({ now: () => now, timeScale });
  store.seedBots(bots);
  const server = new Server(store, opts);
  const h = {
    store, server, token: "",
    advance: (ms: number) => void (now += ms),
    raw: (method: string, path: string, body?: unknown) =>
      server.handle(method, path, h.token, body === undefined ? "" : JSON.stringify(body)),
    status: (method: string, path: string, body?: unknown) => h.raw(method, path, body).status,
    ok: (method: string, path: string, body?: unknown): any => {
      const r = h.raw(method, path, body);
      assert.equal(r.status, 200, `${method} ${path}: ${r.body}`);
      return JSON.parse(r.body);
    },
    login: (device: string) => {
      h.token = h.ok("POST", "/v1/auth/device", { device_id: device }).token;
    },
  };
  h.login("device-secret-abcdefghijklmnop");
  return h;
}

test("the full loop: job, claim, upgrade, race, history", () => {
  const h = harness(60);
  const state = h.ok("GET", "/v1/state");
  assert.equal(state.player.cash, STARTING_CASH);
  assert.equal(state.player.ladder_rank, 61);
  assert.equal(state.player.free_races, FREE_RACES_PER_DAY);
  assert.ok(state.rating > 0);

  const { active } = h.ok("POST", "/v1/jobs/start", { job_id: "tofu_run" });
  assert.equal(active.ready, false);
  assert.ok(active.remaining_seconds > 0);
  assert.equal(h.status("POST", "/v1/jobs/claim"), 409, "early claim");
  assert.equal(h.status("POST", "/v1/jobs/start", { job_id: "tofu_run" }), 409, "second job");

  h.advance(31_000);
  const claim = h.ok("POST", "/v1/jobs/claim");
  assert.equal(claim.cash, 45);
  assert.equal(claim.total_cash, STARTING_CASH + 45);
  assert.equal(h.status("POST", "/v1/jobs/claim"), 409, "double claim");

  const before = h.ok("GET", "/v1/garage");
  const bought = h.ok("POST", "/v1/garage/upgrade", { category: "tires" });
  assert.equal(bought.paid, 180);
  assert.equal(bought.player.upgrades.tires, 1);
  assert.equal(bought.player.cash, claim.total_cash - 180);
  assert.ok(bought.rating > before.rating);

  assert.ok(h.ok("GET", "/v1/race/opponent").opponent.ladder_rank < 61);
  const race = h.ok("POST", "/v1/race/start");
  assert.ok(race.replay.segments.length >= 8);
  assert.ok(race.reward.cash > 0 && race.reward.xp > 0);
  assert.equal(race.free_races_left, FREE_RACES_PER_DAY - 1);
  if (race.won) assert.ok(race.rank_after < race.rank_before);
  else assert.equal(race.rank_after, race.rank_before);

  const { races } = h.ok("GET", "/v1/race/history");
  assert.equal(races.length, 1);
  assert.deepEqual(h.ok("GET", `/v1/race/replay/${races[0].race_id}`), race.replay);
});

test("five free races, then three on the starting rubies, then none until tomorrow", () => {
  const h = harness(40);
  for (let i = 0; i < FREE_RACES_PER_DAY; i++) h.ok("POST", "/v1/race/start");
  assert.equal(h.ok("GET", "/v1/me").player.rubies, STARTING_RUBIES);
  for (let i = 0; i < 3; i++) assert.equal(h.ok("POST", "/v1/race/start").rubies_spent, 15);
  assert.equal(h.status("POST", "/v1/race/start"), 409);
  h.advance(DAY);
  h.ok("POST", "/v1/race/start");
});

test("the economy cannot be cheated through the API", () => {
  const h = harness(20);
  h.ok("POST", "/v1/garage/upgrade", { category: "turbo" });
  assert.equal(h.status("POST", "/v1/garage/upgrade", { category: "turbo" }), 402, "cannot afford tier 2");
  assert.equal(h.status("POST", "/v1/garage/upgrade", { category: "nitrous" }), 400);
  assert.equal(h.status("POST", "/v1/garage/upgrade", { category: "tires", cash: 999999 }), 400, "unknown field");
  assert.equal(h.status("POST", "/v1/driver/allocate", { stat: "bravery", points: 50 }), 402);
  h.token = "";
  assert.equal(h.status("GET", "/v1/state"), 401);
  h.token = "v1.aaaa.bbbb";
  assert.equal(h.status("GET", "/v1/state"), 401);
});

test("a failed operation leaves nothing behind", () => {
  const h = harness(0); // nobody to race: the attempt must not be spent
  assert.equal(JSON.parse(h.raw("POST", "/v1/race/start").body).error, "no_opponent");
  assert.equal(h.ok("GET", "/v1/me").player.free_races, FREE_RACES_PER_DAY);
});

test("rushing a job costs rubies and pays the normal wage", () => {
  const h = harness(10);
  h.ok("POST", "/v1/jobs/start", { job_id: "tofu_run" });
  const rush = h.ok("POST", "/v1/jobs/rush");
  assert.ok(rush.rubies_spent >= 1);
  assert.equal(rush.active.ready, true);
  assert.equal(h.ok("POST", "/v1/jobs/claim").cash, 45);
  assert.ok(h.ok("GET", "/v1/me").player.rubies < STARTING_RUBIES);
});

test("jobs are locked by level", () => {
  assert.equal(harness(10).status("POST", "/v1/jobs/start", { job_id: "shop_shift" }), 400);
});

test("the demo's time scale finishes the first job within two seconds", () => {
  const h = harness(10, undefined, 60);
  h.ok("POST", "/v1/jobs/start", { job_id: "tofu_run" });
  h.advance(2000);
  assert.equal(h.ok("POST", "/v1/jobs/claim").cash, 45);
  assert.deepEqual(h.ok("GET", "/v1/jobs").board.map((j: { duration_seconds: number }) => j.duration_seconds), [1, 3, 15, 60, 240]);
});

test("shop stock is stable within a level, sells once, and equipment changes the rating", () => {
  let tried = 0;
  // Stock depends on a random player id, so look for one with something affordable.
  for (; tried < 50; tried++) {
    const h = harness(3);
    const shop = h.ok("GET", "/v1/shop");
    assert.deepEqual(h.ok("GET", "/v1/shop"), shop);
    assert.equal(h.status("POST", "/v1/shop/buy", { offer_id: "deadbeefdeadbeef" }), 404);
    const offer = shop.offers.find((o: { price_cash?: number }) => o.price_cash && o.price_cash <= STARTING_CASH);
    if (!offer) continue;
    const { item } = h.ok("POST", "/v1/shop/buy", { offer_id: offer.offer_id });
    assert.equal(item.item_id, offer.item_id);
    assert.equal(h.status("POST", "/v1/shop/buy", { offer_id: offer.offer_id }), 409);
    const before = h.ok("GET", "/v1/me").rating;
    assert.ok(h.ok("POST", "/v1/inventory/equip", { item_id: item.id }).rating > before);
    assert.equal(h.status("POST", "/v1/inventory/sell", { item_id: item.id }), 400, "equipped items cannot be sold");
    h.ok("POST", "/v1/inventory/unequip", { item_id: item.id });
    assert.equal(h.ok("POST", "/v1/inventory/sell", { item_id: item.id }).cash_received, item.sell_value);
    return;
  }
  assert.fail("no affordable offer in 50 shops");
});

test("a replayed receipt pays once", () => {
  const h = harness(10);
  const body = { pack_id: "pack_pouch", receipt: "receipt-token-0001" };
  const first = h.ok("POST", "/v1/store/purchase", body);
  assert.equal(first.rubies_granted, 600);
  assert.equal(first.player.rubies, STARTING_RUBIES + 600);
  assert.equal(h.status("POST", "/v1/store/purchase", body), 409);
  assert.equal(h.ok("GET", "/v1/me").player.rubies, STARTING_RUBIES + 600);
});

test("liveries never change a stat", () => {
  const h = harness(10);
  const before = h.ok("GET", "/v1/me");
  h.ok("POST", "/v1/store/purchase", { pack_id: "pack_case", receipt: "livery-test-receipt" });
  h.ok("POST", "/v1/liveries/buy", { livery_id: "impact" });
  h.ok("POST", "/v1/liveries/equip", { livery_id: "impact" });
  const after = h.ok("GET", "/v1/me");
  assert.equal(after.player.livery_id, "impact");
  assert.equal(after.rating, before.rating);
  assert.deepEqual(after.build, before.build);
});

test("the ladder stays a valid order over 60 races", () => {
  const h = harness(50);
  for (let day = 0; day < 12; day++) {
    for (let i = 0; i < FREE_RACES_PER_DAY; i++) h.ok("POST", "/v1/race/start");
    h.advance(DAY);
  }
  assert.deepEqual(h.store.ranks(), Array.from({ length: 51 }, (_, i) => i + 1));
  const { player } = h.ok("GET", "/v1/me");
  assert.equal(player.wins + player.losses, 60);
  assert.ok(player.ladder_rank < 51);
});

test("a second device is a second account", () => {
  const h = harness(3);
  const first = h.ok("GET", "/v1/me").player.id;
  h.login("second-device-secret-qrstuvwx");
  assert.notEqual(h.ok("GET", "/v1/me").player.id, first);
});

test("empty lists are lists", () => {
  const h = harness(5);
  const state = h.ok("GET", "/v1/state");
  for (const k of ["equipped", "inventory", "job_board", "garage", "ladder", "liveries"]) assert.ok(Array.isArray(state[k]), k);
  assert.deepEqual(h.ok("GET", "/v1/race/history").races, []);
});

test("the rate limiter lets a burst of 20 through, then slows down", () => {
  const h = harness(3, {});
  let allowed = 0;
  for (let i = 0; i < 200; i++) if (h.server.allow("flooder")) allowed++;
  assert.equal(allowed, 20);
  h.advance(1000);
  assert.ok(h.server.allow("flooder"));
});
