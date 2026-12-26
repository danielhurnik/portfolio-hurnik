// node test.mjs <path to a paid-mcp-gate checkout with its npm packages installed>
//
// 1. Plays one sequence of calls through the project's gate twice: over its real
//    SQLite store and over the demo's in-memory store. Every result must match.
// 2. Loads the sample documents through the demo's file shims and compares them
//    with what the project loads from disk.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "esbuild";
import { gatePlugin, knowledgeBase, upstreamFrom } from "./build.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const upstream = upstreamFrom(process.argv[2]);
const tmp = mkdtempSync(join(tmpdir(), "pmg-parity-"));

async function load(name, contents, memoryStore) {
  const outfile = join(tmp, `${name}.mjs`);
  await build({
    stdin: { contents, resolveDir: here, loader: "ts" },
    outfile, bundle: true, format: "esm", platform: "node", logLevel: "error",
    // node:sqlite is newer than some esbuild releases know.
    external: ["node:sqlite"],
    plugins: [gatePlugin(upstream, { memoryStore })],
  });
  return import(pathToFileURL(outfile).href);
}

const COMMON = `
  export { Gate } from "@gate/gate.ts";
  export { loadMarkdownDirectory } from "@gate/knowledge/markdown.ts";
`;

try {
  const real = await load("real", `${COMMON} export * from "@gate/store.ts";`, false);
  const demo = await load("demo", `${COMMON} export * from "./src/memory-store.ts";`, true);
  const { config } = await knowledgeBase(upstream);

  const documents = real.loadMarkdownDirectory(join(upstream, "examples/tarnwick/kb"));
  assert.deepEqual(demo.loadMarkdownDirectory("kb"), documents);
  assert.equal(documents.length, 8);

  for (const text of ["", "abc", "a".repeat(55), "a".repeat(56), "a".repeat(64), "příliš žluťoučký kůň ".repeat(40)]) {
    assert.equal(demo.hashApiKey(text), createHash("sha256").update(text).digest("hex"));
  }

  const [expected, actual] = [play(real, config, documents), play(demo, config, documents)];
  assert.equal(actual.length, expected.length);
  expected.forEach((step, i) => assert.deepEqual(actual[i], step, `step ${i}: ${step.name}`));

  // The sequence is only worth something if it reaches every rule.
  const text = JSON.stringify(expected);
  for (const code of ["authentication_required", "payment_required", "price_exceeds_max", "daily_spend_cap_reached", "daily_document_limit_reached", "not_found", "\"owned\"", "\"purchased\"", "\"free\""]) {
    assert.ok(text.includes(code), `the sequence never reaches ${code}`);
  }
  console.log(`ok: ${expected.length} results are the same from the SQLite store and the demo's store`);
} finally {
  rmSync(tmp, { recursive: true, force: true });
}

/** SQL leaves the order of rows with equal sort keys open, so equal rows are put in order of their id first. */
function settleTies(stats) {
  const byId = (key) => (a, b) => (a[key] < b[key] ? -1 : 1);
  stats.topDocuments.sort((a, b) => b.revenueMicros - a.revenueMicros || b.sales - a.sales || byId("docId")(a, b));
  stats.topBuyers.sort((a, b) => b.spendMicros - a.spendMicros || byId("accountId")(a, b));
  stats.paywallByDocument.sort((a, b) => b.hits - a.hits || byId("docId")(a, b));
  return stats;
}

/** Runs the sequence and returns every result, with random ids replaced by their order of appearance. */
function play({ Gate, Store, startOfUtcDay }, baseConfig, documents) {
  const config = structuredClone(baseConfig);
  config.limits.max_new_documents_per_day = 5;
  let now = new Date("2026-03-10T09:00:00.000Z");
  const store = new Store(":memory:");
  const gate = new Gate({ config, documents, store, now: () => new Date(now) });

  const results = [];
  const ids = new Map();
  const plain = (value) =>
    JSON.parse(
      (JSON.stringify(value) ?? "null").replace(/\b(acct|key|rcpt|pmg)_[\w-]+/g, (id, kind) => {
        if (!ids.has(id)) ids.set(id, `${kind}-${ids.size}`);
        return ids.get(id);
      }),
    );
  const step = (name, fn) => {
    let value;
    try {
      value = fn();
    } catch (error) {
      value = { threw: error.message };
    }
    results.push({ name, value: plain(value), stats: settleTies(plain(store.stats(now))) });
    now = new Date(now.getTime() + 60_000);
    return value;
  };
  const hours = (n) => (now = new Date(now.getTime() + n * 3_600_000));
  const usd = (n) => Math.round(n * 1e6);
  const buyer = (name, credit, cap) => {
    const account = step(`create ${name}`, () => store.createAccount({ name, email: `${name}@example.com`, dailyCapMicros: cap && usd(cap), now }));
    if (credit) step(`credit ${name}`, () => store.addCredit(account.id, usd(credit), "initial credit", now));
    const key = step(`key ${name}`, () => {
      const { key, ...rest } = store.createApiKey(account.id, "default", now);
      assert.match(key, /^pmg_[\w-]{32}$/);
      return { key, ...rest, prefix: rest.prefix.length };
    });
    return { id: account.id, key: key.key, keyId: key.id, as: () => ({ account: store.authenticate(key.key) }) };
  };

  const BEARING = "tpr-fa-2019-017";
  const BENCHMARK = "tpr-bm-seal-mtbf-2025";
  const MTBF = "median MTBF of a dual pressurised Plan 53A seal in light hydrocarbons";
  const GAP = "ATEX certification for hydrogen compressors";

  // The walkthrough of the demo.
  step("empty statistics", () => null);
  step("anonymous search", () => gate.search({}, { query: "boiler feed pump thrust bearing keeps failing", limit: 3 }));
  step("anonymous fetch", () => gate.fetch({}, { id: BEARING }));
  step("anonymous passages", () => gate.retrievePassages({}, { query: MTBF, limit: 2 }));
  step("anonymous account", () => gate.accountStatus({}));
  step("free document", () => gate.fetch({}, { id: "tpr-about" }));
  step("unknown document", () => gate.fetch({}, { id: "nope" }));
  const one = buyer("one", 2, 3);
  step("buy", () => gate.fetch(one.as(), { id: BEARING }));
  step("read again", () => gate.fetch(one.as(), { id: BEARING }));
  step("search shows it as owned", () => gate.search(one.as(), { query: "thrust bearing balance drum" }));
  step("passages", () => gate.retrievePassages(one.as(), { query: MTBF, limit: 2, max_price_usd: 1 }));
  step("passages of an owned document", () => gate.retrievePassages(one.as(), { query: "balance line leak-off flow", limit: 1 }));
  step("over the price limit", () => gate.fetch(one.as(), { id: BENCHMARK, max_price_usd: 0.5 }));
  step("passages over the price limit", () => gate.retrievePassages(one.as(), { query: MTBF, limit: 2, max_price_usd: 0.1 }));
  step("out of credit", () => gate.fetch(one.as(), { id: BENCHMARK }));
  step("gap", () => gate.search(one.as(), { query: GAP }));
  step("gap, other spelling", () => gate.search({}, { query: `  ${GAP.toUpperCase()} ` }));
  step("gap outside ASCII", () => gate.search({}, { query: "ÚDRŽBA Kompresorů" }));
  step("gap outside ASCII, lower case", () => gate.search({}, { query: "údržba kompresorů" }));
  step("only stop words", () => gate.search({}, { query: "how is it" }));
  step("account", () => gate.accountStatus(one.as()));

  // Caps, limits, expiry.
  step("top up", () => store.addCredit(one.id, usd(2), "top-up", now));
  step("daily cap", () => {
    gate.fetch(one.as(), { id: BENCHMARK });
    return gate.fetch(one.as(), { id: "tpr-fa-2021-042" }).ok && gate.fetch(one.as(), { id: "tpr-fa-2023-008" }).ok && gate.fetch(one.as(), { id: "tpr-fg-cavitation" });
  });
  step("daily cap, passages", () => gate.retrievePassages(one.as(), { query: MTBF, limit: 5 }));
  const two = buyer("two", 20);
  for (const doc of documents) step(`two buys ${doc.id}`, () => gate.fetch(two.as(), { id: doc.id }));
  step("owned documents", () => store.activeEntitlements(two.id, now));
  step("exact balance", () => {
    const { balanceMicros } = store.getAccount(two.id);
    const line = { tool: "fetch", itemId: "x", docId: "x", collection: "c", amountMicros: balanceMicros };
    const charge = (lines) => store.charge({ accountId: two.id, lines, dailyCapMicros: usd(1000), now });
    return [charge([line, { ...line, amountMicros: 1 }]), store.getAccount(two.id), charge([line]), store.getAccount(two.id), charge([{ ...line, amountMicros: 1 }])];
  });
  step("bought today", () => [store.documentsBoughtSince(two.id, startOfUtcDay(now)), store.spentSinceMicros(two.id, startOfUtcDay(now))]);
  hours(23);
  step("next day, bearing still owned?", () => gate.fetch(one.as(), { id: BENCHMARK }));
  hours(3);
  step("access has ended", () => gate.accountStatus(one.as()));
  step("buy once more", () => gate.fetch(one.as(), { id: "tpr-fg-cavitation" }));

  // Keys and accounts.
  const three = buyer("three", 0);
  step("no credit at all", () => gate.fetch(three.as(), { id: BEARING }));
  step("bad credit", () => store.addCredit(three.id, 0));
  step("credit for nobody", () => store.addCredit("acct_none", 5));
  step("key for nobody", () => store.createApiKey("acct_none"));
  step("charge for nobody", () => store.charge({ accountId: "acct_none", lines: [], dailyCapMicros: 1, now }));
  step("revoke", () => [store.revokeApiKey(three.keyId, now), store.revokeApiKey(three.keyId, now), store.authenticate(three.key) ?? null]);
  step("keys", () => store.listApiKeys(three.id).map((k) => ({ ...k, prefix: k.prefix.length })));
  step("disable", () => [store.setAccountDisabled(two.id, true, now), store.authenticate(two.key) ?? null, store.setAccountDisabled("acct_none", true, now)]);
  step("enable", () => [store.setAccountDisabled(two.id, false, now), store.authenticate(two.key)]);
  step("wrong key", () => store.authenticate("pmg_wrong") ?? null);
  step("accounts", () => store.listAccounts());
  step("ledger", () => [store.ledger({ limit: 100 }), store.ledger({ accountId: one.id, limit: 3 })]);
  hours(24 * 8);
  step("a week later", () => null);
  hours(24 * 30);
  step("a month later", () => null);
  store.close();
  return results;
}
