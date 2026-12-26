import { formatUsd } from "@gate/money.ts";
import { esc } from "@gate/pages.ts";
import type { Session } from "./session.ts";

// The publisher's side, laid out as a statement. The numbers are the object
// that the project's own dashboard (/admin) is rendered from: store.stats().

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const clock = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

/** `data-key` names a row and `data-was` holds what it showed, so that changed rows can be marked. */
const row = (key: string, main: string, value: string, sub = "") =>
  `<li data-key="${esc(key)}" data-was="${esc(`${main}|${value}|${sub}`)}"><span class="main">${main}${sub ? `<small>${sub}</small>` : ""}</span><span class="value">${value}</span></li>`;

const section = (title: string, lead: string, rows: string[], empty: string) =>
  `<section><h3>${title}</h3>${rows.length ? `<p class="lead">${lead}</p><ul class="rows">${rows.join("")}</ul>` : `<p class="empty">${empty}</p>`}</section>`;

export function renderPublisher(root: HTMLElement, session: Session): void {
  const stats = session.stats();
  const before = new Map([...root.querySelectorAll<HTMLElement>("[data-key]")].map((el) => [el.dataset.key, el.dataset.was]));
  const title = (id: string) => esc(session.gate.index.documents.get(id)?.title ?? id);
  const revenue = formatUsd(stats.revenue.allTimeMicros);
  const lost = stats.paywall7d;

  root.innerHTML = `
    <header>
      <h2>The publisher</h2>
      <p class="lead">What Tarnwick learns from your agent. It starts empty.</p>
    </header>
    <div class="revenue" data-key="revenue" data-was="${esc(revenue)}"><span>Revenue</span><strong>${revenue}</strong>
      <small>${stats.paidItems7d ? `${plural(stats.paidItems7d, "paid delivery", "paid deliveries")} to ${plural(stats.accounts.active7d, "buyer")}` : "nothing sold yet"}</small></div>
    <ul class="rows sums">
      ${row("searches", "Free searches", String(stats.searches7d))}
      ${row("prepaid", "Prepaid, not yet spent", formatUsd(stats.outstandingCreditMicros))}
      ${row("lost", `Stopped at the paywall${lost.hits ? `, ${lost.hits}×` : ""}`, `<span class="${lost.valueMicros ? "warn" : ""}">${formatUsd(lost.valueMicros)}</span>`)}
    </ul>
    ${section(
      "Questions without a good answer",
      "What to write next.",
      stats.unmetDemand.map((q) =>
        row(`gap:${q.query}`, `“${esc(q.query)}”`, `${q.searches}×`, q.bestCoverage ? `the best match covers ${Math.round(q.bestCoverage * 100)}% of the words` : "no match at all"),
      ),
      "Searches that match less than half of the question appear here.",
    )}
    ${section(
      "Wanted, but not bought",
      "Leads for the sales team.",
      stats.paywallByDocument.map((d) =>
        row(`wall:${d.docId}`, title(d.docId), `${d.hits}×`, d.anonymousHits === d.hits ? "no key" : d.anonymousHits ? `${d.anonymousHits}× no key, ${d.hits - d.anonymousHits}× not enough credit` : "not enough credit"),
      ),
      "Documents that stopped an agent at the paywall appear here.",
    )}
    ${section(
      "Best sellers",
      "By revenue.",
      stats.topDocuments.map((d) => row(`sale:${d.docId}`, title(d.docId), formatUsd(d.revenueMicros), plural(d.sales, "sale"))),
      "No sales yet.",
    )}
    ${section(
      "Ledger",
      "Changes to the buyer's balance, newest first.",
      stats.recent.map((r) =>
        row(
          `ledger:${r.receiptId}:${r.itemId}`,
          r.kind === "credit" ? esc(r.note) : `<code>${esc(r.itemId)}</code>`,
          `${r.amountMicros > 0 ? "+" : ""}${formatUsd(r.amountMicros)}`,
          `${clock(r.ts)} ${esc(r.kind === "credit" ? "credit" : r.tool)}`,
        ),
      ),
      "The ledger is empty.",
    )}`;

  if (!before.size) return;
  let first: HTMLElement | undefined;
  for (const el of root.querySelectorAll<HTMLElement>("[data-key]")) {
    if (before.get(el.dataset.key) === el.dataset.was) continue;
    el.classList.add("changed");
    // The searches counter moves on every search, so it never pulls the view.
    if (el.dataset.key !== "searches") first ??= el;
  }
  if (!first) return;
  const top = first.getBoundingClientRect().top - root.getBoundingClientRect().top;
  if (top < 0 || top > root.clientHeight - 60) root.scrollTo({ top: root.scrollTop + top - 60 });
}
