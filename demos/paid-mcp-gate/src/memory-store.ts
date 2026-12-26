// The demo's stand-in for src/store.ts of paid-mcp-gate, which needs node:sqlite.
// Same interface, same rules, arrays and maps instead of tables. `npm test`
// runs one sequence of calls through both and compares every result.

import type {
  Account,
  ChargeLine,
  ChargeResult,
  EventInput,
  LedgerRow,
  Stats,
  Store as SqliteStore,
} from "@gate/store.ts";
import { sha256Hex } from "./sha256.ts";

/** Everything the real store offers, apart from the raw database handle. */
type StoreApi = Pick<SqliteStore, Exclude<keyof SqliteStore, "db">>;

type LedgerEntry = Omit<LedgerRow, "accountName"> & { collection: string | null };
type EventEntry = {
  ts: string;
  accountId: string | null;
  kind: string;
  query: string | null;
  docId: string | null;
  topCoverage: number | null;
  amountMicros: number | null;
};
type KeyEntry = { id: string; accountId: string; hash: string; prefix: string; label: string | null; revokedAt: string | null; createdAt: string };

const DAY_MS = 86_400_000;

function randomBase64Url(bytes: number): string {
  const raw = crypto.getRandomValues(new Uint8Array(bytes));
  return btoa(String.fromCharCode(...raw)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function hashApiKey(key: string): string {
  return sha256Hex(key);
}

export function newId(prefix: string): string {
  return `${prefix}_${randomBase64Url(9)}`;
}

export function startOfUtcDay(now: Date): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

const compare = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
const sum = <T>(rows: T[], value: (row: T) => number) => rows.reduce((total, row) => total + value(row), 0);

// SQLite's LOWER() changes ASCII letters only and TRIM() removes spaces only.
const sqlLowerTrim = (text: string) => text.replace(/^ +| +$/g, "").replace(/[A-Z]/g, (c) => c.toLowerCase());

function groupBy<T>(rows: T[], key: (row: T) => string): Array<[string, T[]]> {
  const groups = new Map<string, T[]>();
  for (const row of rows) {
    const list = groups.get(key(row));
    if (list) list.push(row);
    else groups.set(key(row), [row]);
  }
  return [...groups].sort(([a], [b]) => compare(a, b));
}

export class Store implements StoreApi {
  private readonly accounts = new Map<string, Account>();
  private readonly keys: KeyEntry[] = [];
  /** Append-only, like the table: rows are pushed and never changed. */
  private readonly entries: LedgerEntry[] = [];
  private readonly entitlements = new Map<string, Map<string, { expiresAt: string; receiptId: string }>>();
  private readonly events: EventEntry[] = [];

  constructor(_path?: string) {}

  close(): void {}

  // ---- accounts & keys -----------------------------------------------------

  createAccount(input: { name: string; email?: string; dailyCapMicros?: number; now?: Date }): Account {
    const account: Account = {
      id: newId("acct"),
      name: input.name,
      email: input.email ?? null,
      balanceMicros: 0,
      dailyCapMicros: input.dailyCapMicros ?? null,
      createdAt: (input.now ?? new Date()).toISOString(),
      disabledAt: null,
    };
    this.accounts.set(account.id, account);
    return { ...account };
  }

  // Copies, never the stored object: a caller holds a snapshot, as with a database row.
  getAccount(id: string): Account | undefined {
    const account = this.accounts.get(id);
    return account && { ...account };
  }

  listAccounts(): Account[] {
    return [...this.accounts.values()].sort((a, b) => compare(a.createdAt, b.createdAt)).map((account) => ({ ...account }));
  }

  setAccountDisabled(id: string, disabled: boolean, now = new Date()): boolean {
    const account = this.accounts.get(id);
    if (!account) return false;
    account.disabledAt = disabled ? now.toISOString() : null;
    return true;
  }

  createApiKey(accountId: string, label?: string, now = new Date()): { id: string; key: string; prefix: string } {
    if (!this.accounts.has(accountId)) throw new Error(`Unknown account ${accountId}`);
    const key = `pmg_${randomBase64Url(24)}`;
    const id = newId("key");
    const prefix = key.slice(0, 10);
    this.keys.push({ id, accountId, hash: hashApiKey(key), prefix, label: label ?? null, revokedAt: null, createdAt: now.toISOString() });
    return { id, key, prefix };
  }

  revokeApiKey(keyId: string, now = new Date()): boolean {
    const key = this.keys.find((k) => k.id === keyId && k.revokedAt === null);
    if (!key) return false;
    key.revokedAt = now.toISOString();
    return true;
  }

  listApiKeys(accountId: string): Array<{ id: string; prefix: string; label: string | null; revokedAt: string | null }> {
    return this.keys
      .filter((k) => k.accountId === accountId)
      .sort((a, b) => compare(a.createdAt, b.createdAt))
      .map(({ id, prefix, label, revokedAt }) => ({ id, prefix, label, revokedAt }));
  }

  authenticate(key: string): Account | undefined {
    const hash = hashApiKey(key);
    const found = this.keys.find((k) => k.hash === hash && k.revokedAt === null);
    const account = found && this.getAccount(found.accountId);
    return account && account.disabledAt === null ? account : undefined;
  }

  // ---- money ---------------------------------------------------------------

  addCredit(accountId: string, amountMicros: number, note?: string, now = new Date()): { receiptId: string; balanceMicros: number } {
    if (!Number.isInteger(amountMicros) || amountMicros <= 0) throw new Error("Credit amount must be positive");
    const account = this.accounts.get(accountId);
    if (!account) throw new Error(`Unknown account ${accountId}`);
    account.balanceMicros += amountMicros;
    const receiptId = newId("rcpt");
    this.entries.push({
      receiptId,
      accountId,
      ts: now.toISOString(),
      kind: "credit",
      amountMicros,
      tool: null,
      itemId: null,
      docId: null,
      collection: null,
      note: note ?? null,
    });
    return { receiptId, balanceMicros: account.balanceMicros };
  }

  private charges(since = "", accountId?: string): LedgerEntry[] {
    return this.entries.filter((e) => e.kind === "charge" && e.ts >= since && (accountId === undefined || e.accountId === accountId));
  }

  spentSinceMicros(accountId: string, since: Date): number {
    return sum(this.charges(since.toISOString(), accountId), (e) => -e.amountMicros);
  }

  documentsBoughtSince(accountId: string, since: Date): number {
    const bought = this.charges(since.toISOString(), accountId).filter((e) => e.tool === "fetch");
    return new Set(bought.map((e) => e.docId)).size;
  }

  /** All checks come before the first write, so a refused charge leaves no trace. */
  charge(input: { accountId: string; lines: ChargeLine[]; dailyCapMicros: number; now: Date; grantAccessUntil?: Date }): ChargeResult {
    const { accountId, lines, dailyCapMicros, now } = input;
    const totalMicros = sum(lines, (line) => line.amountMicros);
    const account = this.accounts.get(accountId);
    if (!account) throw new Error(`Unknown account ${accountId}`);
    const spentTodayMicros = this.spentSinceMicros(accountId, startOfUtcDay(now));
    if (spentTodayMicros + totalMicros > dailyCapMicros) {
      return { ok: false, reason: "daily_spend_cap", totalMicros, spentTodayMicros, capMicros: dailyCapMicros };
    }
    if (account.balanceMicros < totalMicros) {
      return { ok: false, reason: "insufficient_funds", totalMicros, balanceMicros: account.balanceMicros };
    }
    const receiptId = newId("rcpt");
    for (const { tool, itemId, docId, collection, amountMicros } of lines) {
      this.entries.push({ receiptId, accountId, ts: now.toISOString(), kind: "charge", amountMicros: -amountMicros, tool, itemId, docId, collection, note: null });
    }
    account.balanceMicros -= totalMicros;
    if (input.grantAccessUntil) {
      const owned = this.entitlements.get(accountId) ?? new Map();
      this.entitlements.set(accountId, owned);
      for (const { docId } of lines) owned.set(docId, { expiresAt: input.grantAccessUntil.toISOString(), receiptId });
    }
    return { ok: true, receiptId, totalMicros, balanceAfterMicros: account.balanceMicros };
  }

  activeEntitlement(accountId: string, docId: string, now: Date): { expiresAt: string; receiptId: string } | undefined {
    const grant = this.entitlements.get(accountId)?.get(docId);
    return grant && grant.expiresAt > now.toISOString() ? { ...grant } : undefined;
  }

  activeEntitlements(accountId: string, now: Date): Array<{ docId: string; expiresAt: string }> {
    return [...(this.entitlements.get(accountId) ?? [])]
      .filter(([, grant]) => grant.expiresAt > now.toISOString())
      .sort(([a, x], [b, y]) => compare(y.expiresAt, x.expiresAt) || compare(a, b))
      .map(([docId, { expiresAt }]) => ({ docId, expiresAt }));
  }

  ledger(options: { accountId?: string; limit: number }): LedgerRow[] {
    return this.entries
      .filter((e) => !options.accountId || e.accountId === options.accountId)
      .reverse()
      .slice(0, options.limit)
      .map(({ collection: _collection, ...row }) => ({ ...row, accountName: this.accounts.get(row.accountId)!.name }));
  }

  // ---- analytics -----------------------------------------------------------

  recordEvent(event: EventInput, now = new Date()): void {
    this.events.push({
      ts: now.toISOString(),
      accountId: event.accountId ?? null,
      kind: event.kind,
      query: event.query ?? null,
      docId: event.docId ?? null,
      topCoverage: event.topCoverage ?? null,
      amountMicros: event.amountMicros ?? null,
    });
  }

  stats(now = new Date()): Stats {
    const iso = (msAgo: number) => new Date(now.getTime() - msAgo).toISOString();
    const day = iso(DAY_MS);
    const week = iso(7 * DAY_MS);
    const month = iso(30 * DAY_MS);
    const events = (kind: string, since: string) => this.events.filter((e) => e.kind === kind && e.ts >= since);
    const revenue = (rows: LedgerEntry[]) => sum(rows, (e) => -e.amountMicros);
    const latest = (rows: EventEntry[]) => rows.reduce((last, e) => (e.ts > last ? e.ts : last), "");
    const anonymous = (rows: EventEntry[]) => rows.filter((e) => e.accountId === null).length;

    const allCharges = this.charges();
    const weekCharges = this.charges(week);
    const paywall = events("paywall", week);
    return {
      revenue: { last24hMicros: revenue(this.charges(day)), last7dMicros: revenue(weekCharges), allTimeMicros: revenue(allCharges) },
      paidItems7d: weekCharges.length,
      accounts: { total: this.accounts.size, active7d: new Set(weekCharges.map((e) => e.accountId)).size },
      outstandingCreditMicros: sum([...this.accounts.values()], (a) => a.balanceMicros),
      searches7d: events("search", week).length,
      paywall7d: { hits: paywall.length, anonymousHits: anonymous(paywall), valueMicros: sum(paywall, (e) => e.amountMicros ?? 0) },
      topDocuments: groupBy(allCharges, (e) => e.docId!)
        .map(([docId, rows]) => ({ docId, collection: rows[0]!.collection!, revenueMicros: revenue(rows), sales: rows.length }))
        .sort((a, b) => b.revenueMicros - a.revenueMicros || b.sales - a.sales)
        .slice(0, 10),
      topBuyers: groupBy(allCharges, (e) => e.accountId)
        .map(([accountId, rows]) => ({ accountId, name: this.accounts.get(accountId)!.name, spendMicros: revenue(rows), items: rows.length }))
        .sort((a, b) => b.spendMicros - a.spendMicros)
        .slice(0, 10),
      unmetDemand: groupBy(
        events("search", month).filter((e) => e.query !== null && (e.topCoverage ?? 0) < 0.5),
        (e) => sqlLowerTrim(e.query!),
      )
        .map(([query, rows]) => ({
          query,
          searches: rows.length,
          bestCoverage: Math.max(...rows.map((e) => e.topCoverage ?? 0)),
          lastSeen: latest(rows),
        }))
        .sort((a, b) => b.searches - a.searches || compare(b.lastSeen, a.lastSeen))
        .slice(0, 10),
      paywallByDocument: groupBy(events("paywall", month).filter((e) => e.docId !== null), (e) => e.docId!)
        .map(([docId, rows]) => ({ docId, hits: rows.length, anonymousHits: anonymous(rows), lastSeen: latest(rows) }))
        .sort((a, b) => b.hits - a.hits)
        .slice(0, 10),
      recent: this.ledger({ limit: 20 }),
    };
  }
}
