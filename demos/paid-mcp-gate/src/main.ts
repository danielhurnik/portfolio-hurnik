import "./demo.css";
import type { AccountStatus, FetchResponse, GateError, LicenseTerms, Offering, PassagesResponse, Receipt, SearchResponse, SearchResult } from "@gate/gate.ts";
import { formatUsd, usdToMicros } from "@gate/money.ts";
import { esc } from "@gate/pages.ts";
import { renderMarkdown } from "./markdown-view.ts";
import { renderPublisher } from "./publisher-view.ts";
import { ACCOUNT_NAME, CREDIT_USD, DAILY_CAP_USD, Session, type Args, type Call } from "./session.ts";
import { nextStep, STEP_COUNT, type Seen, type Step } from "./walkthrough.ts";

const PASSAGES = 2;
const IDEAS = [
  "boiler feed pump thrust bearing keeps failing",
  "pump makes a gravel noise near the suction",
  "why is my seal leaking after a rebuild",
  "vibration only at some speeds after a VFD retrofit",
  "how long does a mechanical seal last",
  "median MTBF of a dual pressurised Plan 53A seal in light hydrocarbons",
  "ATEX certification for hydrogen compressors",
];

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const log = $("log");
const limit = $<HTMLSelectElement>("limit");
const question = $<HTMLInputElement>("question");
const publisher = $("publisher");

const usd = (amount: number) => formatUsd(usdToMicros(amount));
const time = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

let session: Session;
let seen: Seen;
let step: Step | undefined;
let lastQuery = "";
let queue: Promise<unknown> = Promise.resolve();

// ---- the log -------------------------------------------------------------

type Cost = { text: string; kind: "free" | "paid" | "refused" | "in" };
const FREE: Cost = { text: "free", kind: "free" };
const REFUSED: Cost = { text: "refused", kind: "refused" };

type Entry = {
  title: string;
  cost?: Cost;
  /** Who speaks first: the agent calling a tool, or the publisher at a command line. */
  from?: "agent" | "publisher";
  said: string;
  answer: string;
  effect?: string;
  raw?: [request: unknown, response: unknown];
};

function add(entry: Entry): void {
  const element = document.createElement("article");
  element.className = "entry";
  element.innerHTML = `
    <header><h2>${esc(entry.title)}</h2>${entry.cost ? `<span class="cost ${entry.cost.kind}">${esc(entry.cost.text)}</span>` : ""}</header>
    <div class="line said"><span class="who">${entry.from ?? "agent"} →</span><code>${entry.said}</code></div>
    <div class="line"><span class="who">gate ←</span><div class="answer">${entry.answer}</div></div>
    ${
      entry.effect || entry.raw
        ? `<footer>${entry.effect ? `<button type="button" class="effect" data-do="look">Publisher: ${esc(entry.effect)}</button>` : ""}${
            entry.raw
              ? `<details><summary>MCP messages</summary><pre tabindex="0">${esc(entry.raw.map((m) => JSON.stringify(m, null, 2)).join("\n\n"))}</pre></details>`
              : ""
          }</footer>`
        : ""
    }`;
  const first = log.childElementCount === 0;
  log.append(element);
  // Not scrollIntoView: inside an iframe it would scroll the page around the demo too.
  if (!first) log.scrollTo({ top: element.offsetTop - log.offsetTop - 12, behavior: calm() ? "auto" : "smooth" });
  $("live").textContent = `${entry.title}. ${entry.cost?.text ?? ""}`;
}

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** search(query: "…", limit: 4) */
const toolCall = (name: string, args: Args) =>
  `<b>${esc(name)}</b>(${Object.entries(args)
    .map(([key, value]) => `<i>${esc(key)}:</i> ${esc(JSON.stringify(value))}`)
    .join(", ")})`;

const button = (text: string, data: Record<string, string>, look = "") =>
  `<button type="button" class="${look}" ${Object.entries(data)
    .map(([key, value]) => `data-${key}="${esc(value)}"`)
    .join(" ")}>${esc(text)}</button>`;

// ---- what the gate answers -------------------------------------------------

const MATCH = { strong: 3, partial: 2, weak: 1 };
const meter = (match: SearchResult["match"]) =>
  `<span class="match ${match}"><span class="ticks" aria-hidden="true">${"<i></i>".repeat(MATCH[match])}${"<s></s>".repeat(3 - MATCH[match])}</span>${match} match</span>`;

function searchResults({ results, query }: SearchResponse): string {
  if (!results.length) return `<p>No matching documents. The gate suggests other keywords.</p>`;
  const passages = results.some((r) => r.access === "paid")
    ? `<p class="aside">Need one fact, not a report? A passage costs 25% of its document. ${button(`Buy the ${PASSAGES} best passages`, { do: "passages", query })}</p>`
    : "";
  return `<ol class="results">${results
    .map(
      (r) => `<li>
        <div><h3>${esc(r.title)}</h3><p>${esc(r.summary ?? r.snippet)}</p><p class="why">${meter(r.match)} in “${esc(r.matched_section)}”</p></div>
        ${button(r.access === "paid" ? `Read for ${usd(r.price_usd)}` : r.access === "owned" ? "Read again, owned" : "Read, free", { do: "fetch", id: r.id }, r.match === "strong" ? "solid" : "")}
      </li>`,
    )
    .join("")}</ol>${passages}`;
}

const leader = (label: string, value: string) => `<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`;

function receiptSlip(receipt: Receipt, items: Array<[string, string]>): string {
  return `<dl class="receipt"><div class="no"><dt>Receipt</dt><dd>${esc(receipt.receipt_id ?? "none, free")}</dd></div>
    ${items.map(([label, value]) => leader(label, value)).join("")}
    ${leader("Charged", usd(receipt.charged_usd))}
    ${receipt.balance_usd === null ? "" : leader("Balance", usd(receipt.balance_usd))}
    ${receipt.access_expires_at ? leader("Free to re-read until", time(receipt.access_expires_at)) : ""}</dl>`;
}

function terms(license: LicenseTerms, cite: string[]): string {
  return `<div class="terms">
    <h3>Licence</h3>
    <p>AI training ${esc(license.ai_training)}. Redistribution ${esc(license.redistribution)}. Keep a copy for at most ${license.max_cache_hours} hours.
    Licensed to <code>${esc(license.licensee ?? "anyone")}</code></p>
    <h3>Cite as</h3>${cite.map((line) => `<p>${esc(line)}</p>`).join("")}</div>`;
}

const paperwork = (slip: string, legal: string) => `<div class="paperwork">${slip}${legal}</div>`;

function documentAnswer(doc: FetchResponse): string {
  return `${paperwork(receiptSlip(doc.receipt, [["Item", doc.id]]), terms(doc.license, [doc.citation.attribution]))}
    <div class="document" data-open="false"><h3>${esc(doc.title)}</h3><div class="body">${renderMarkdown(doc.text)}</div>
    ${button("Show the whole document", { do: "unfold" }, "quiet")}</div>`;
}

function passagesAnswer({ passages, license, receipt }: PassagesResponse): string {
  if (!passages.length) return "<p>No passage matches, so nothing was charged.</p>";
  const cite = [...new Set(passages.map((p) => p.citation.attribution))];
  return `${paperwork(receiptSlip(receipt, passages.map((p) => [`#${p.id.split("#")[1]} ${p.heading}`, usd(p.price_usd)])), terms(license, cite))}
    ${passages
      .map((p) => `<div class="document passage"><h3>${esc(p.heading)}</h3><p class="why">${meter(p.match)} from “${esc(p.doc_title)}”</p><div class="body">${renderMarkdown(p.text)}</div></div>`)
      .join("")}`;
}

function refusal(error: GateError): string {
  const actions: string[] = [];
  if (error.error === "authentication_required") actions.push(button(`Get a key with ${usd(CREDIT_USD)} of demo credit`, { do: "key" }, "solid"));
  if (error.error === "payment_required") actions.push(button(`Add ${usd(CREDIT_USD)} of demo credit`, { do: "credit" }, "solid"));
  if (error.error === "price_exceeds_max") actions.push(button("Remove the price limit", { do: "unlimit" }));
  if (error.error === "daily_spend_cap_reached") actions.push(button("Skip to tomorrow", { do: "skip" }, "solid"));
  return `<div class="refusal"><p><code>${esc(error.error)}</code></p><p>${esc(error.message)}</p>
    ${error.how_to_get_access ? `<p class="aside">${esc(error.how_to_get_access.instructions)}</p>` : ""}${actions.length ? `<p>${actions.join(" ")}</p>` : ""}</div>`;
}

/** The difference one call made on the publisher's side, in words. */
function effectOf({ before, after }: Call<unknown>): string {
  const revenue = after.revenue.allTimeMicros - before.revenue.allTimeMicros;
  if (revenue > 0) return `${formatUsd(revenue)} of revenue`;
  const lost = after.paywall7d.valueMicros - before.paywall7d.valueMicros;
  if (lost > 0) return `paywall hit, ${formatUsd(lost)} of demand not converted`;
  const gaps = (stats: Call<unknown>["after"]) => stats.unmetDemand.reduce((n, q) => n + q.searches, 0);
  if (gaps(after) > gaps(before)) return "a question the knowledge base does not cover";
  return after.searches7d > before.searches7d ? "one more search logged" : "nothing new to see";
}

// ---- actions ---------------------------------------------------------------

const cap = (): Args => (limit.value ? { max_price_usd: Number(limit.value) } : {});

function lift(kind: "open" | "shut"): void {
  const barrier = document.querySelector(".barrier")!;
  barrier.classList.remove("open", "shut");
  void barrier.getBoundingClientRect();
  barrier.classList.add(kind);
}

async function call<T>(name: string, args: Args, describe: (call: Call<T>) => Pick<Entry, "title" | "cost" | "answer">): Promise<Call<T>> {
  const result = await session.call<T>(name, args);
  const { outcome } = result;
  if (name === "fetch" || name === "retrieve_passages") {
    if (!outcome.ok) seen.add(outcome.error.error);
    lift(outcome.ok ? "open" : "shut");
  }
  add({ ...describe(result), said: toolCall(name, args), effect: effectOf(result), raw: [result.request, result.response] });
  return result;
}

const REFUSALS: Partial<Record<GateError["error"], string>> = {
  authentication_required: "Paywall: the agent needs a key",
  payment_required: "Out of credit",
  price_exceeds_max: "Too expensive for the limit you set",
  daily_spend_cap_reached: "The account's daily cap stops the agent",
};
const refused = (error: GateError) => ({ title: REFUSALS[error.error] ?? "The gate refuses", cost: REFUSED, answer: refusal(error) });

const search = (query: string) =>
  call<SearchResponse>("search", { query, limit: 3 }, ({ outcome }) => {
    lastQuery = query;
    seen.add("search");
    if (!outcome.ok) return refused(outcome.error);
    const best = outcome.value.results[0]?.match;
    if (!best || best === "weak") seen.add("gap");
    const title = !best ? "Nothing found" : best === "weak" ? "Only weak matches, so the agent should not pay" : "Search results, with prices";
    return { title, cost: FREE, answer: searchResults(outcome.value) };
  });

const paidOr = (receipt: Receipt): Cost => (receipt.charged_usd ? { text: usd(receipt.charged_usd), kind: "paid" } : FREE);

const fetchDocument = (id: string) =>
  call<FetchResponse>("fetch", { id, ...cap() }, ({ outcome }) => {
    if (!outcome.ok) return refused(outcome.error);
    const { receipt } = outcome.value;
    if (receipt.access === "purchased") seen.add("bought");
    const title = { purchased: "Document bought", owned: "Already owned, nothing charged", free: "A free document" }[receipt.access];
    return { title, cost: paidOr(receipt), answer: documentAnswer(outcome.value) };
  });

const buyPassages = (query: string) =>
  call<PassagesResponse>("retrieve_passages", { query, limit: PASSAGES, ...cap() }, ({ outcome }) => {
    if (!outcome.ok) return refused(outcome.error);
    const { receipt, passages } = outcome.value;
    seen.add("passages");
    const title = receipt.charged_usd ? `${passages.length} passages bought` : passages.length ? "Passages you may read for free" : "No passages found";
    return { title, cost: paidOr(receipt), answer: passagesAnswer(outcome.value) };
  });

const accountStatus = () =>
  call<AccountStatus>("get_account", {}, ({ outcome }) => {
    if (!outcome.ok) return { ...refused(outcome.error), title: "No key, so no account to show" };
    const a = outcome.value;
    const owned = a.owned_documents.map((d) => `<li><span>${esc(d.title)}</span>${button("Read again", { do: "fetch", id: d.id })}</li>`).join("");
    return {
      title: "The agent checks its account",
      cost: FREE,
      answer: `<dl class="receipt wide">${leader("Balance", usd(a.balance_usd))}${leader("Spent today", `${usd(a.spent_today_usd)} of ${usd(a.daily_spend_cap_usd)}`)}${leader("Documents owned now", String(a.owned_documents.length))}</dl>
        ${owned ? `<ul class="owned">${owned}</ul><p class="aside">Access to a document lasts ${session.gate.config.access.entitlement_hours} hours. ${button("Skip to tomorrow", { do: "skip" })}</p>` : ""}`,
    };
  });

const priceList = () =>
  call<Offering>("get_offering", {}, ({ outcome }) => {
    if (!outcome.ok) return refused(outcome.error);
    const o = outcome.value;
    const price = ({ min, max }: { min: number; max: number }) => (max === 0 ? "free" : min === max ? usd(min) : `${usd(min)} to ${usd(max)}`);
    return {
      title: "What is for sale",
      cost: FREE,
      answer: `<p>${esc(o.description)}</p><dl class="receipt wide">${o.collections.map((c) => leader(`${c.title} (${c.documents})`, price(c.fetch_price_usd))).join("")}</dl>
        <p class="aside">Per document. Passages: ${esc(o.pricing.retrieve_passages)}.</p>`,
    };
  });

function openAccount(): void {
  if (session.key) return;
  const { account, prefix } = session.openAccount();
  seen.add("key");
  add({
    title: "The publisher gives the agent a key",
    cost: { text: `+${usd(CREDIT_USD)}`, kind: "in" },
    from: "publisher",
    said: `npm run pmg -- <b>account create</b> <i>--name</i> "${esc(ACCOUNT_NAME)}" <i>--credit</i> ${CREDIT_USD} <i>--daily-cap</i> ${DAILY_CAP_USD}`,
    answer: `<p>Account <code>${esc(account.id)}</code> has ${formatUsd(account.balanceMicros)} of prepaid credit and may spend ${usd(DAILY_CAP_USD)} a day.
      The agent now sends the key <code>${esc(prefix)}…</code> with every call. The ledger keeps only its SHA-256 hash.</p>
      <p class="aside">Today the publisher does this by hand on the command line. Buying credit online is not built yet.</p>`,
    effect: "a new buyer with prepaid credit",
  });
}

function addCredit(): void {
  if (!session.key) return;
  const account = session.topUp();
  add({
    title: "The publisher adds credit",
    cost: { text: `+${usd(CREDIT_USD)}`, kind: "in" },
    from: "publisher",
    said: `npm run pmg -- <b>credit add</b> <i>--account</i> ${esc(account.id)} <i>--usd</i> ${CREDIT_USD}`,
    answer: `<p>The balance is now ${formatUsd(account.balanceMicros)}.</p>`,
    effect: "more prepaid credit",
  });
}

function skipDay(): void {
  session.skipDay();
  add({
    title: "A day later",
    from: "publisher",
    said: "the demo's clock moves 24 hours ahead",
    answer: "<p>Documents bought before have to be bought again, and the daily cap starts from zero.</p>",
  });
}

async function connect(): Promise<void> {
  const tools = await session.listTools();
  const { documents, publisher: owner } = session.gate.offering();
  const own: Record<string, string> = { get_offering: "prices", get_account: "account" };
  add({
    title: "Your agent connects and asks what it can do",
    said: "<b>tools/list</b>",
    answer: `<ul class="tools">${tools
      .map((tool) => `<li><code>${esc(tool.name)}</code><span>${esc(tool.title)}</span>${own[tool.name] ? button("Call", { do: own[tool.name]! }) : ""}</li>`)
      .join("")}</ul>`,
  });
  log.firstElementChild!.insertAdjacentHTML(
    "beforebegin",
    `<div class="intro"><p><strong>${esc(owner.name.replace(/ \(.*\)/, ""))}</strong> has ${documents} documents about pumps that break. Your AI agent needs an answer from them. Decide what it does, and watch what the publisher sees.</p>
    <details><summary>What is real in this demo</summary><p>The search, the prices, the paywall rules and the five MCP tools are the project's own code, running in this page. Each step is a real MCP request and response between the project's server and an MCP client. The network and the SQLite database are replaced by stand-ins in memory. Nothing is sent anywhere, and starting over erases everything.</p></details></div>`,
  );
}

// ---- keeping the screen in step ----------------------------------------------

function refresh(): void {
  const account = session.account();
  $("wallet-key").innerHTML = account
    ? `<strong>${formatUsd(account.balanceMicros)}</strong> credit <button type="button" class="quiet" data-do="account">Account</button>`
    : `<strong>No key</strong> searching only`;
  renderPublisher(publisher, session);

  step = nextStep(session, seen);
  if (!step && document.activeElement === $("next")) log.focus({ preventScroll: true });
  $("next").hidden = !step;
  $("done").hidden = !!step;
  if (step) {
    $("next").querySelector(".step")!.textContent = `${step.number}/${STEP_COUNT}`;
    $("next").querySelector(".do")!.textContent = step.text;
  } else {
    $("done").textContent = "That is the whole loop. See what the publisher learned, or keep asking.";
  }
}

const agentTab = $("tab-agent");
const publisherTab = $("tab-publisher");
const news = publisherTab.querySelector<HTMLElement>(".news")!;

function show(tab: "agent" | "publisher"): void {
  document.body.dataset.tab = tab;
  for (const [element, name] of [[agentTab, "agent"], [publisherTab, "publisher"]] as const) {
    element.setAttribute("aria-selected", String(name === tab));
    element.tabIndex = name === tab ? 0 : -1;
  }
  if (tab === "publisher") news.hidden = true;
}

/** Runs one action at a time, so a fast double click cannot buy out of order. */
function run(action: () => unknown): void {
  queue = queue
    .then(async () => {
      const before = JSON.stringify(session.stats());
      await action();
      refresh();
      if (document.body.dataset.tab === "agent" && JSON.stringify(session.stats()) !== before) news.hidden = false;
    })
    .catch((error: unknown) => console.error(error));
}

function start(): void {
  session = new Session();
  seen = new Set();
  lastQuery = "";
  limit.value = "";
  question.value = "";
  log.replaceChildren();
  publisher.replaceChildren();
  show("agent");
  run(async () => {
    await connect();
    log.scrollTop = 0;
  });
  run(() => (news.hidden = true));
}

const ACTIONS: Record<string, (data: DOMStringMap, element: HTMLElement) => void> = {
  search: ({ query }) => run(() => search(query!)),
  fetch: ({ id }) => run(() => fetchDocument(id!)),
  passages: ({ query }) => run(() => buyPassages(query!)),
  key: () => run(openAccount),
  credit: () => run(addCredit),
  skip: () => run(skipDay),
  account: () => run(accountStatus),
  prices: () => run(priceList),
  unlimit: () => {
    limit.value = "";
    limit.focus();
  },
  look: () => {
    show("publisher");
    publisher.focus({ preventScroll: true });
  },
  unfold: (_data, element) => {
    const box = element.closest<HTMLElement>(".document")!;
    const open = box.dataset.open !== "true";
    box.dataset.open = String(open);
    element.textContent = open ? "Show less" : "Show the whole document";
  },
};

document.addEventListener("click", (event) => {
  const element = (event.target as Element).closest<HTMLElement>("[data-do]");
  if (element) ACTIONS[element.dataset.do!]?.(element.dataset, element);
});

// "toggle" does not bubble, so it is caught on the way down.
log.addEventListener(
  "toggle",
  (event) => {
    const box = event.target as HTMLDetailsElement;
    const below = box.getBoundingClientRect().bottom - log.getBoundingClientRect().bottom;
    if (box.open && below > 0) log.scrollBy({ top: below + 12, behavior: calm() ? "auto" : "smooth" });
  },
  true,
);

$("ideas").innerHTML = IDEAS.map((query) => button(query, { do: "search", query })).join("");
$("reset").addEventListener("click", start);
$("next").addEventListener("click", () => {
  const current = step;
  if (!current) return;
  if (current.limit !== undefined) limit.value = current.limit;
  const [action, data] = current.action;
  ACTIONS[action]!(data as DOMStringMap, $("next"));
});
$("ask").addEventListener("submit", (event) => {
  event.preventDefault();
  const query = question.value.trim();
  if (query) run(() => search(query));
  else question.focus();
});
$("passages").addEventListener("click", () => {
  const query = question.value.trim() || lastQuery;
  if (query) run(() => buyPassages(query));
  else question.focus();
});
for (const [tab, name, other] of [[agentTab, "agent", publisherTab], [publisherTab, "publisher", agentTab]] as const) {
  tab.addEventListener("click", () => show(name));
  tab.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      other.click();
      other.focus();
    }
  });
}

start();
