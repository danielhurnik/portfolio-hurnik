// The only changes made to the app's own source. Each text must be found
// exactly once, so the build stops if the app has moved on.
export const patches = [
  // Real money: the button must not look like a payment.
  {
    file: "app/(tabs)/shop.tsx",
    from: /Development build: purchases are granted without a store receipt\. Real receipt validation is\s+required before release\./,
    to: "Demo: nothing is sold here. There is no payment and no card. The buttons only add play rubies.",
  },
  { file: "app/(tabs)/shop.tsx", from: 'title="Purchase"', to: 'title="Add play rubies (demo, no payment)"' },
  { file: "app/(tabs)/shop.tsx", from: "${pack.price_usd}</Text>", to: "free here</Text>" },
  { file: "app/(tabs)/shop.tsx", from: "`${pack.name} credited.`", to: "`${pack.name} added. No payment was made.`" },

  // A phone reloads these two screens with a pull. A browser has no pull to
  // refresh, so the ladder reloads when the player changes and the shop when the
  // level does (the stock depends on it).
  {
    file: "app/(tabs)/ladder.tsx",
    from: "  }, [load, mode]);",
    to: "  }, [load, mode, state?.player]);",
  },
  {
    file: "app/(tabs)/shop.tsx",
    from: "    void load();\n  }, [load]);",
    to: "    void load();\n  }, [load, state?.player.driver_level]);",
  },
];
