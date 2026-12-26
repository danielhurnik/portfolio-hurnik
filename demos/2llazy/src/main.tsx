import "./shims/buffer";
import { createRoot } from "react-dom/client";
import "@/app/globals.css";
import "./fonts";
import "./demo.css";
import favicon from "@/app/favicon.ico";
import { cssColorVariables } from "@/theme/tokens";
import { App } from "./App";
import { seedDatabase } from "./data/seed";
import { notify } from "./notice";
import { answerApiInPage } from "./server";
import { keepAppPathsBehindHash } from "./shims/router";
import { openReasonsOnTap } from "./tapForReasons";

const INVENTED_HOST = /(^|\.)example\.com$/;
const SEARCH_SESSION_KEY = "job_search_session";
const FIRST_SEARCH = "React developer";

/** The search page restores its last results from here. The database starts empty again, so the results must too. */
function forgetLastSearch(): void {
  try {
    sessionStorage.removeItem(SEARCH_SESSION_KEY);
  } catch {
    // Storage is blocked. Upstream copes with that as well.
  }
}

function stopLinksToInventedPostings(event: MouseEvent): void {
  const link = event.target instanceof Element ? event.target.closest("a") : null;
  if (!link || !INVENTED_HOST.test(link.hostname)) return;
  event.preventDefault();
  notify("This posting is invented, so there is no page to open. In the app this opens it on the job board.");
}

/** Presses the first example search, so that a visitor sees results without having to guess what to type. */
function runFirstSearch(): void {
  if (!/^#?\/?$/.test(window.location.hash)) return;
  const example = () => [...document.querySelectorAll<HTMLButtonElement>("main button")].find((button) => button.textContent === FIRST_SEARCH);
  const observer = new MutationObserver(() => {
    const button = example();
    if (!button) return;
    observer.disconnect();
    button.click();
  });
  observer.observe(document.body, { childList: true, subtree: true });
}

/** Upstream puts "You already applied" above the list. Far down the list, pressing Track would seem to do nothing. */
function bringAlertsIntoView(): void {
  new MutationObserver((changes) => {
    for (const node of changes.flatMap((change) => [...change.addedNodes])) {
      if (!(node instanceof HTMLElement)) continue;
      const alert = node.matches("[role=alert]") ? node : node.querySelector("[role=alert]");
      if (alert?.closest("main")) alert.scrollIntoView({ block: "nearest" });
    }
  }).observe(document.body, { childList: true, subtree: true });
}

keepAppPathsBehindHash();
answerApiInPage();
forgetLastSearch();
openReasonsOnTap();
document.addEventListener("click", stopLinksToInventedPostings, true);
document.addEventListener("auxclick", stopLinksToInventedPostings, true);
for (const [name, value] of Object.entries(cssColorVariables)) document.documentElement.style.setProperty(name, String(value));

document.querySelector<HTMLLinkElement>("link[rel=icon]")!.href = favicon;

await seedDatabase();
bringAlertsIntoView();
runFirstSearch();
createRoot(document.getElementById("root")!).render(<App />);
