// Loaded before the app. Three jobs: answer the app's requests, keep the
// address bar still, and run the small demo bar above the app.
import { Server } from "../server/api.ts";
import { Store } from "../server/store.ts";

declare const API_URL: string;
declare global {
  var HAIRPIN_BASE: string;
}

// --- the stand-in server ---

const store = new Store({ timeScale: 60 }); // the same compression as the project's dev.sh
store.seedBots(120); // the server's default
const server = new Server(store);
const realFetch = globalThis.fetch.bind(globalThis);

globalThis.fetch = async (input, init) => {
  const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
  if (!url.startsWith(API_URL)) return realFetch(input, init);
  const token = (new Headers(init?.headers).get("Authorization") ?? "").replace(/^Bearer /, "").trim();
  const body = typeof init?.body === "string" ? init.body : "";
  const reply = server.handle(init?.method ?? "GET", url.slice(API_URL.length), token, body);
  return new Response(reply.body, { status: reply.status, headers: { "Content-Type": "application/json" } });
};

// --- routing ---
// expo-router would change the address to .../jobs, which is not a file, so a
// reload would be a 404. The app gets its own history instead: the address
// stays the same, and Back leaves the demo rather than stepping through tabs.

globalThis.HAIRPIN_BASE = location.pathname;

const setState = history.replaceState.bind(history);
let entries: unknown[] = [null];
let at = 0;
setState(null, "");

history.pushState = (state) => {
  entries = [...entries.slice(0, at + 1), state];
  at++;
  setState(state, "");
};
history.replaceState = (state) => {
  entries[at] = state;
  setState(state, "");
};
history.go = (delta = 0) => {
  const next = at + delta;
  if (delta === 0 || !(next in entries)) return;
  at = next;
  setState(entries[at], "");
  setTimeout(() => dispatchEvent(new PopStateEvent("popstate", { state: entries[at] })));
};
history.back = () => history.go(-1);
history.forward = () => history.go(1);

// The tabs are links. Opening one in a new browser tab would ask for a file that is not there.
for (const type of ["click", "auxclick"] as const) {
  addEventListener(type, (e) => {
    const link = e.target instanceof Element && e.target.closest("#root a[href]");
    if (link && (e.ctrlKey || e.metaKey || e.shiftKey || e.button === 1)) e.preventDefault();
  }, true);
}

// --- demo bar ---

addEventListener("DOMContentLoaded", () => {
  const about = document.getElementById("about") as HTMLElement;
  const toggle = document.getElementById("about-toggle") as HTMLButtonElement;
  const show = (open: boolean) => {
    about.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
  };
  toggle.onclick = () => show(about.hidden);
  (document.getElementById("about-close") as HTMLButtonElement).onclick = () => {
    show(false);
    toggle.focus();
  };
  addEventListener("keydown", (e) => e.key === "Escape" && show(false));
  (document.getElementById("reset") as HTMLButtonElement).onclick = () => location.reload();
});
