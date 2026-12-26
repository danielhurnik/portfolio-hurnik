# ThirdSpace, browser demo

Builds `public/demos/thirdspace/` from ThirdSpace, an Expo and React Native app that shows who is out nearby and would not mind company.
The app's source is private, so none of it is in this folder: only the build script and a few small files that take the place of parts the demo does not need.

## Rebuild

You need Node 22 or newer and access to the ThirdSpace repository.

```sh
gh repo clone danielhurnik/ThirdSpace /some/temporary/folder
npm ci --prefix /some/temporary/folder
node build.mjs /some/temporary/folder
```

Use a fresh clone. The script changes it in place, and stops if it finds an `.env` file there, because Expo writes such values into the bundle.

## What is real

The screens, the navigation, the validation and the data layer are the app's own, built with its own demo mode.
That mode already swaps the backend for one in memory, and the native map for a sketch of Prague.

## What this folder changes

- `entry.js` starts the router at `/` in any folder, with a made-up account that has already registered. One tap on the welcome screen leads to the map. After signing out, the next sign-in asks for a birthday, a name and a photo as usual.
- `history.js` keeps navigation in memory. The address of the page never changes, so a reload always starts the demo again.
- `storage.js`, `no-supabase.js`, `notifications.js` and `web-browser.js` stand in for libraries that the demo has no use for.
- `DemoBar.tsx` replaces three switches on the map with one: a busy night or a quiet one.
- `build.mjs` puts invented places in the sample data instead of real pubs, removes the Expo project id, and turns absolute paths into relative ones.
- `index.html` holds the app, a line that says what is made up, and "Start over".

DM Sans and Fraunces are under the SIL Open Font License, included next to the fonts.
