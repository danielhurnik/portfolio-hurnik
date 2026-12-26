/**
 * The part of the Prisma client that 2LLazy calls, over arrays in memory.
 * Upstream's own queries run against it unchanged. The data is gone when the tab reloads.
 */
type Row = Record<string, unknown>;
type Where = Record<string, unknown>;
type Shape = Record<string, boolean | { select?: Shape; include?: Shape }>;

interface Relation {
  table: TableName;
  from: string;
  to: string;
  many?: boolean;
}

type TableName =
  | "user" | "userProfile" | "jobPosting" | "application" | "interview" | "calendarEvent" | "userFavourite"
  | "jobFeedback" | "jobEmbedding" | "cvDocument" | "account" | "applyObstacle" | "webDomain";

interface Query {
  where?: Where;
  select?: Shape;
  include?: Shape;
  orderBy?: Record<string, "asc" | "desc">;
  take?: number;
  distinct?: string[];
}

const now = () => new Date();

const DEFAULTS: Partial<Record<TableName, () => Row>> = {
  jobPosting: () => ({ scrapedAt: now(), firstSeenAt: now(), expiredAt: null }),
  application: () => ({
    status: "PENDING", appliedAt: null, errorMessage: null, appliedVia: null, evidencePath: null, notes: null,
  }),
  interview: () => ({ durationMinutes: 60, timezone: "UTC", notes: null, googleCalendarEventId: null }),
  calendarEvent: () => ({ durationMinutes: 60, notes: null, googleCalendarEventId: null }),
  jobFeedback: () => ({ score: null }),
  cvDocument: () => ({ uploadedAt: now() }),
};

const RELATIONS: Partial<Record<TableName, Record<string, Relation>>> = {
  jobPosting: {
    applications: { table: "application", from: "id", to: "jobId", many: true },
    favouritedBy: { table: "userFavourite", from: "id", to: "jobId", many: true },
  },
  application: {
    job: { table: "jobPosting", from: "jobId", to: "id" },
    interview: { table: "interview", from: "id", to: "applicationId" },
  },
  interview: { application: { table: "application", from: "applicationId", to: "id" } },
  userFavourite: { job: { table: "jobPosting", from: "jobId", to: "id" } },
  jobFeedback: { job: { table: "jobPosting", from: "jobId", to: "id" } },
};

const TABLES: TableName[] = [
  "user", "userProfile", "jobPosting", "application", "interview", "calendarEvent", "userFavourite", "jobFeedback",
  "jobEmbedding", "cvDocument", "account", "applyObstacle", "webDomain",
];

const rows = Object.fromEntries(TABLES.map((name) => [name, []])) as unknown as Record<TableName, Row[]>;
let nextId = 1;

const plain = (value: unknown): unknown => (value instanceof Date ? value.getTime() : (value ?? null));
const isFilter = (value: unknown): value is Row => typeof value === "object" && value !== null && !(value instanceof Date);

function matchesValue(value: unknown, filter: unknown): boolean {
  if (!isFilter(filter)) return plain(value) === plain(filter);
  const actual = plain(value);
  const fold = (text: unknown) => (filter.mode === "insensitive" ? String(text).toLowerCase() : String(text));
  return Object.entries(filter).every(([operator, wanted]) => {
    switch (operator) {
      case "mode": return true;
      case "in": return (wanted as unknown[]).includes(value);
      case "notIn": return !(wanted as unknown[]).includes(value);
      case "not": return actual !== plain(wanted);
      case "contains": return actual !== null && fold(value).includes(fold(wanted));
      case "gte": return actual !== null && (actual as number) >= (plain(wanted) as number);
      case "gt": return actual !== null && (actual as number) > (plain(wanted) as number);
      case "lt": return actual !== null && (actual as number) < (plain(wanted) as number);
      default: throw new Error(`The demo database does not know the filter "${operator}"`);
    }
  });
}

const related = (row: Row, { table, from, to }: Relation): Row[] => rows[table].filter((other) => other[to] === row[from]);

function matches(table: TableName, row: Row, where: Where = {}): boolean {
  return Object.entries(where).every(([key, filter]) => {
    if (filter === undefined) return true;
    if (key === "OR") return (filter as Where[]).some((option) => matches(table, row, option));
    const relation = RELATIONS[table]?.[key];
    if (relation) {
      const wanted = (relation.many ? (filter as { some: Where }).some : filter) as Where;
      return related(row, relation).some((other) => matches(relation.table, other, wanted));
    }
    const isCompoundKey = key.includes("_") && isFilter(filter);
    return isCompoundKey ? matches(table, row, filter) : matchesValue(row[key], filter);
  });
}

function shaped(table: TableName, row: Row, { select, include }: Pick<Query, "select" | "include">): Row {
  const result: Row = select ? {} : { ...row };
  for (const [key, wanted] of Object.entries(select ?? include ?? {})) {
    if (!wanted) continue;
    const relation = RELATIONS[table]?.[key];
    if (!relation) {
      result[key] = row[key] ?? null;
      continue;
    }
    const nested = related(row, relation).map((other) => shaped(relation.table, other, wanted === true ? {} : wanted));
    result[key] = relation.many ? nested : (nested[0] ?? null);
  }
  return result;
}

function find(table: TableName, { where, orderBy, take, distinct }: Query): Row[] {
  let found = rows[table].filter((row) => matches(table, row, where));
  const [order] = Object.entries(orderBy ?? {});
  if (order) {
    const [key, direction] = order;
    const sign = direction === "desc" ? -1 : 1;
    found = [...found].sort((a, b) => {
      const [left, right] = [plain(a[key]) as number, plain(b[key]) as number];
      return left === right ? 0 : (left > right ? 1 : -1) * sign;
    });
  }
  if (distinct) {
    const seen = new Set<string>();
    found = found.filter((row) => {
      const key = distinct.map((field) => String(row[field])).join("|");
      return seen.has(key) ? false : Boolean(seen.add(key));
    });
  }
  return take === undefined ? found : found.slice(0, take);
}

const defined = (data: Row): Row => Object.fromEntries(Object.entries(data).filter(([, value]) => value !== undefined));

function insert(table: TableName, data: Row): Row {
  const row = { id: `demo-${table}-${nextId++}`, createdAt: now(), updatedAt: now(), ...DEFAULTS[table]?.(), ...defined(data) };
  rows[table].push(row);
  return row;
}

function removeWhere(table: TableName, where?: Where): number {
  const kept = rows[table].filter((row) => !matches(table, row, where));
  const count = rows[table].length - kept.length;
  rows[table] = kept;
  return count;
}

function model(table: TableName) {
  const first = (query: Query): Row | undefined => find(table, { ...query, take: 1 })[0];
  const needed = (query: Query): Row => {
    const row = first(query);
    if (!row) throw new Error("Record not found");
    return row;
  };
  const findFirst = async (query: Query = {}) => {
    const row = first(query);
    return row ? shaped(table, row, query) : null;
  };
  const update = async (query: Query & { data: Row }) => {
    const row = needed(query);
    Object.assign(row, defined(query.data), { updatedAt: now() });
    return shaped(table, row, query);
  };
  return {
    findFirst,
    findUnique: findFirst,
    findUniqueOrThrow: async (query: Query) => shaped(table, needed(query), query),
    findMany: async (query: Query = {}) => find(table, query).map((row) => shaped(table, row, query)),
    create: async ({ data, ...query }: Query & { data: Row }) => shaped(table, insert(table, data), query),
    createMany: async ({ data }: { data: Row[] }) => ({ count: data.map((row) => insert(table, row)).length }),
    update,
    upsert: async (query: Query & { create: Row; update: Row }) =>
      first(query) ? update({ ...query, data: query.update }) : shaped(table, insert(table, query.create), query),
    delete: async (query: Query) => {
      const row = needed(query);
      removeWhere(table, { id: row.id });
      return shaped(table, row, query);
    },
    deleteMany: async ({ where }: Query) => ({ count: removeWhere(table, where) }),
    groupBy: async ({ by, where, _count }: { by: string[]; where?: Where; _count: true | { _all: true } }) => {
      const groups = new Map<string, Row[]>();
      for (const row of find(table, { where })) {
        const key = by.map((field) => String(row[field])).join("|");
        groups.set(key, [...(groups.get(key) ?? []), row]);
      }
      return [...groups.values()].map((group) => ({
        ...Object.fromEntries(by.map((field) => [field, group[0][field]])),
        _count: _count === true ? group.length : { _all: group.length },
      }));
    },
  };
}

const WEEKS_IN_STATS = 8;
const MS_PER_DAY = 86_400_000;

function mondayOf(date: Date): string {
  const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate() - ((date.getDay() + 6) % 7));
  const twoDigits = (value: number) => String(value).padStart(2, "0");
  return `${monday.getFullYear()}-${twoDigits(monday.getMonth() + 1)}-${twoDigits(monday.getDate())}`;
}

const tally = (keys: string[]) => {
  const counts = new Map<string, number>();
  for (const key of keys) counts.set(key, (counts.get(key) ?? 0) + 1);
  return [...counts.entries()].sort(([a], [b]) => (a < b ? -1 : 1));
};

/** Upstream has three raw SQL statements: an advisory lock and the two groupings behind the stats page. */
async function queryRaw(sql: TemplateStringsArray, userId: string): Promise<Row[]> {
  const text = sql.join("?");
  if (text.includes("pg_advisory_xact_lock")) return [];
  const applications = find("application", { where: { userId } });
  if (text.includes("DATE_TRUNC('week'")) {
    const since = Date.now() - WEEKS_IN_STATS * 7 * MS_PER_DAY;
    const recent = applications.map((row) => row.createdAt as Date).filter((date) => date.getTime() > since);
    return tally(recent.map(mondayOf)).map(([week, count]) => ({ week, count }));
  }
  if (text.includes("GROUP BY j.source")) {
    const sourceOf = (row: Row) => String(rows.jobPosting.find((job) => job.id === row.jobId)?.source);
    return tally(applications.map(sourceOf)).map(([source, count]) => ({ source, count }));
  }
  throw new Error("The demo database does not know this SQL statement");
}

const models = Object.fromEntries(TABLES.map((name) => [name, model(name)])) as Record<TableName, ReturnType<typeof model>>;

export const prisma = {
  ...models,
  $queryRaw: queryRaw,
  $transaction: async (work: unknown): Promise<unknown> =>
    typeof work === "function" ? work(prisma) : Promise.all(work as Promise<unknown>[]),
};
