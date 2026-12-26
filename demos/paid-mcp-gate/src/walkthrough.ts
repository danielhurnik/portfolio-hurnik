import { formatUsd } from "@gate/money.ts";
import type { Session } from "./session.ts";

// The next thing worth trying, in the order of the project's own `npm run demo`.
// Whatever the visitor does on their own counts, so steps already seen are left out.

/** Gate errors met so far, plus: search, gap, key, bought, passages. */
export type Seen = Set<string>;

export type Step = {
  number: number;
  text: string;
  action: [name: string, data: Record<string, string>];
  /** Price limit to set first; "" clears it. */
  limit?: string;
};

const FAILURE = "tpr-fa-2019-017";
const BENCHMARK = "tpr-bm-seal-mtbf-2025";

type Plan = { done: string[]; make: (session: Session) => Omit<Step, "number"> | undefined };

const PLANS: Plan[] = [
  { done: ["search"], make: () => ({ text: "Search: a pump bearing keeps failing", action: ["search", { query: "boiler feed pump thrust bearing keeps failing" }] }) },
  { done: ["authentication_required", "key"], make: () => ({ text: "Try to read the best match without a key", action: ["fetch", { id: FAILURE }], limit: "" }) },
  { done: ["key"], make: () => ({ text: "Get a key with some demo credit", action: ["key", {}] }) },
  {
    done: ["bought"],
    make: (session) => ({ text: `Buy the failure analysis for ${price(session, FAILURE)}`, action: ["fetch", { id: FAILURE }], limit: "" }),
  },
  {
    done: ["passages"],
    make: () => ({
      text: "Buy two passages, not a whole report",
      action: ["passages", { query: "median MTBF of a dual pressurised Plan 53A seal in light hydrocarbons" }],
      limit: "",
    }),
  },
  {
    done: ["price_exceeds_max"],
    make: (session) =>
      owns(session, BENCHMARK)
        ? undefined
        : { text: `Set a $0.50 limit, then try a ${price(session, BENCHMARK)} report`, action: ["fetch", { id: BENCHMARK }], limit: "0.5" },
  },
  {
    done: ["payment_required", "daily_spend_cap_reached"],
    make: (session) => {
      const balance = session.account()?.balanceMicros ?? 0;
      const tooDear = session.gate.documents.find((doc) => session.gate.prices.documentPrice(doc) > balance && !owns(session, doc.id));
      return tooDear && { text: "Remove the limit and run out of credit", action: ["fetch", { id: tooDear.id }], limit: "" };
    },
  },
  { done: ["gap"], make: () => ({ text: "Ask something the documents do not cover", action: ["search", { query: "ATEX certification for hydrogen compressors" }] }) },
];

export const STEP_COUNT = PLANS.length;

const price = (session: Session, id: string) => formatUsd(session.gate.prices.documentPrice(session.gate.index.documents.get(id)!));
const owns = (session: Session, id: string) => {
  const account = session.account();
  return !!account && !!session.store.activeEntitlement(account.id, id, session.now());
};

export function nextStep(session: Session, seen: Seen): Step | undefined {
  for (const [index, plan] of PLANS.entries()) {
    if (plan.done.some((mark) => seen.has(mark))) continue;
    const step = plan.make(session);
    if (step) return { number: index + 1, ...step };
  }
  return undefined;
}
