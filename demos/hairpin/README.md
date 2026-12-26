# Hairpin browser demo

[Hairpin](https://github.com/danielhurnik/Hairpin) is an idle racing game about Japanese mountain passes: a Go server
that holds all the rules, and an Expo / React Native app that only draws what the server tells it.

This folder makes a version that runs in a browser with nothing to install. The app is the real one, exported for the
web from a Hairpin checkout. The Go server cannot run in a page, so a TypeScript port of it does.

## The point of the project, and what the demo loses

In the real game the server decides and the app cannot cheat. In this demo the server's rules run in the same page as the
app, so that protection is gone. The rules are the same, the place they run is not. The demo says so on screen.

## Build and test

```bash
npm install
npm test                                  # about 30 seconds, most of it simulated races
node build.mjs <path to a Hairpin checkout>
```

The build copies the checkout's `client/` to a work folder, installs its packages, applies `patches.mjs`, runs
`expo export --platform web` and writes the result to `public/demos/hairpin/`. The checkout is only read. Needs Node 22.6
or newer. The preview image is a screenshot and is not made by the build.

| Path | What it is |
|---|---|
| `server/content.ts` | content tables converted from `content.go` and `track.go` |
| `server/rng.ts` | Go's `math/rand/v2` generator |
| `server/game.ts` | stats, rating, race simulation, progression, drops, shop stock (`internal/game`) |
| `server/store.ts` | accounts, garage, jobs, races, ladder, shop (`internal/store`), in memory |
| `server/api.ts` | the `/v1/...` endpoints, checks and error codes (`internal/api`) |
| `shell/` | the page around the app: answers the app's requests, keeps the address still, demo bar |
| `patches.mjs` | the few changes made to the app's source |
| `test/` | the checks from `race_test.go` and `loop_test.go`, run against the port |

## What differs from the real thing

- **Server.** State is kept in memory, not in SQLite. Session tokens are random strings, not signed ones. A reload starts
  over.
- **Account.** You start with exactly what a fresh account gets: 500 yen, 50 rubies, a stock car, the last place on the
  ladder and five free races. Nothing is given in advance.
- **Time.** Job timers run 60 times faster, as in the project's own `dev.sh`. The first job takes a second instead of 30.
- **Rivals.** 120 generated drivers, made by the same code path as the server's. There are no other players.
- **Rubies.** The real app would sell them for money. Here the buttons say that nothing is sold and just add rubies,
  which is what the server's development mode does.
- **Two reloads.** On a phone you pull to refresh the ladder and the shop. A browser has no such gesture, so those two
  screens reload by themselves when something about you changes.

## How close the port is

The random number generator follows Go's algorithm step by step (PCG-DXSM, the same integer reduction and the same
ziggurat for normal draws), and values are drawn in the same order as in the Go code. Its first outputs match Go's
reference values. The port was not compared race by race with a running Go server, so treat "the same seed gives the same
race" as intended, not proven. The odds are checked: over 200,000 races a favourite with a 5% better rating wins 65.4%
(the Hairpin README says 65.3%), and 58.9% of close races change lead (README: 59%).

Known quirks of the server were ported as they are, for example that the rival shown before a race is not always the one
you race.
