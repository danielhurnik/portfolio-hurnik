import { useSyncExternalStore } from "react";

/**
 * A hash router behind the next/navigation and next/link stand-ins.
 * Inside an iframe it never adds history entries, so the Back button of the page around it keeps working.
 */
export interface Place {
  path: string;
  search: string;
  /** Goes up on refresh(), which makes the page load its data again. */
  version: number;
}

const isEmbedded = (() => {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
})();
const nativeReplaceState = window.history.replaceState.bind(window.history);
const nativePushState = window.history.pushState.bind(window.history);

function parse(href: string): Pick<Place, "path" | "search"> {
  const [path, search = ""] = href.split("?");
  return { path: path || "/", search };
}

const fromHash = () => parse(window.location.hash.replace(/^#/, "") || "/");

let place: Place = { ...fromHash(), version: 0 };
const listeners = new Set<() => void>();

function update(next: Place): void {
  place = next;
  listeners.forEach((listener) => listener());
}

function go(href: string, write: typeof nativeReplaceState): void {
  const next = parse(href);
  const isNewPage = next.path !== place.path;
  write(null, "", `#${href}`);
  update({ ...next, version: place.version });
  if (isNewPage) window.scrollTo(0, 0);
}

export const router = {
  push: (href: string) => go(href, isEmbedded ? nativeReplaceState : nativePushState),
  replace: (href: string) => go(href, nativeReplaceState),
  refresh: () => update({ ...place, version: place.version + 1 }),
};

export const currentPath = () => place.path;

/** The calendar writes "/interviews?month=..." to the address bar by itself. Keep that behind the hash. */
export function keepAppPathsBehindHash(): void {
  window.history.replaceState = (state, title, url) => {
    if (typeof url !== "string" || !url.startsWith("/")) return nativeReplaceState(state, title, url);
    nativeReplaceState(state, title, `#${url}`);
    place = { ...parse(url), version: place.version };
  };
  window.addEventListener("hashchange", () => update({ ...fromHash(), version: place.version }));
  window.addEventListener("popstate", () => update({ ...fromHash(), version: place.version }));
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const usePlace = (): Place => useSyncExternalStore(subscribe, () => place);
