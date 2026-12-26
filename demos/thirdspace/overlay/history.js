// The interface expo-router expects of its history, without touching window.history.
export function createMemoryHistory() {
  let index = 0;
  let items = [];
  return {
    get index() {
      return index;
    },
    get: (i) => items[i],
    backIndex({ path }) {
      for (let i = index - 1; i >= 0; i--) if (items[i].path === path) return i;
      return -1;
    },
    push(item) {
      items = [...items.slice(0, index + 1), item];
      index = items.length - 1;
    },
    replace(item) {
      if (!items.length) index = 0;
      items[index] = item;
    },
    go(n) {
      index = Math.min(Math.max(index + n, 0), Math.max(items.length - 1, 0));
      return Promise.resolve();
    },
    // Only browser Back and Forward would call this, and they belong to the page around the demo.
    listen: () => () => {},
  };
}
