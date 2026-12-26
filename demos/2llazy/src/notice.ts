import { useSyncExternalStore } from "react";

/** One short message at the bottom of the screen, for the places where the demo stops. */
let notice: { text: string; id: number } | null = null;
const listeners = new Set<() => void>();

function show(next: typeof notice): void {
  notice = next;
  listeners.forEach((listener) => listener());
}

export const notify = (text: string) => show({ text, id: Date.now() });
export const clearNotice = () => show(null);
export const useNotice = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => notice,
  );
