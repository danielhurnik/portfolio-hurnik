// Builds the ThirdSpace browser demo into public/demos/thirdspace. See README.md.
//
//   node build.mjs <throwaway clone of ThirdSpace, after npm ci>
//
// The clone is changed in place, and only in code that is there for the demo.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.resolve(here, "../../public/demos/thirdspace");
const app = path.resolve(process.argv[2] ?? "");
if (!process.argv[2] || !fs.existsSync(path.join(app, "src/api/demo/client.ts"))) {
  throw new Error("Give the path of a throwaway clone of ThirdSpace.");
}
// A real key in the environment would be inlined into the public bundle.
const secrets = fs.readdirSync(app).filter((f) => f.startsWith(".env") && f !== ".env.example");
if (secrets.length) throw new Error(`Use a clean clone, this one has ${secrets.join(", ")}.`);

// 1. The demo's own code and data.
function edit(file, changes) {
  const full = path.join(app, file);
  let text = fs.readFileSync(full, "utf8");
  for (const [from, to] of changes) {
    if (typeof from === "string" ? text.includes(from) : from.test(text)) text = text.replaceAll(from, to);
    else if (!text.includes(to)) throw new Error(`${file} no longer contains ${from}`);
  }
  fs.writeFileSync(full, text);
}

edit("src/api/demo/client.ts", [
  // Invented places instead of real pubs.
  ["U Zlatého tygra", "U Tří sousedů"],
  ["Hostinec U Černého vola", "Hostinec U Souseda"],
  ["Kavárna Čekárna", "Kavárna U Okna"],
  ["Pivnice U Rudolfina", "Pivnice U Mostu"],
  ["Vinohradský pivovar", "Pivovar Na Kopci"],
  ["Lokál Dlouhááá", "Lokál Za Rohem"],
  [/address: "[^"]*"/g, "address: null"],
  // Plainer punctuation in the invented invitations and messages.
  ["breakup — come", "breakup, come"],
  ["mic — anyone", "mic, anyone"],
  ["Sign-up at the bar from eight.", "Sign up at the bar."],
  ["Doors are open, it's the basement — follow", "Doors are open. It's in the basement, follow"],
  ["I'm in — about", "I'm in, about"],
  ["${state.name} — see you", "${state.name}, see you"],
]);
edit("app/(auth)/sign-in.tsx", [["needed — the button", "needed, the button"]]);
// The Expo project id has no use on the web.
edit("app.config.js", [[/extra: \{ eas: \{[^}]*\} \}/g, "extra: {}"]]);

const overlay = path.join(app, "portfolio-demo");
fs.rmSync(overlay, { recursive: true, force: true });
fs.cpSync(path.join(here, "overlay"), overlay, { recursive: true });
fs.renameSync(path.join(overlay, "metro.config.js"), path.join(app, "metro.config.js"));

// 2. ThirdSpace's own web export, in its own demo mode.
const run = spawnSync(process.execPath, ["scripts/demo.js", "export", "--platform", "web", "--clear"], {
  cwd: app,
  stdio: "inherit",
  env: { ...process.env, EXPO_NO_TELEMETRY: "1", EXPO_OFFLINE: "1", CI: "1" },
});
if (run.status) process.exit(run.status);

// 3. One script, five fonts and a page, all by relative path.
const dist = path.join(app, "dist");
const jsDir = path.join(dist, "_expo/static/js/web");
const [bundle, ...more] = fs.readdirSync(jsDir).filter((f) => f.endsWith(".js"));
if (more.length) throw new Error("Expected one bundle.");
let js = fs.readFileSync(path.join(jsDir, bundle), "utf8");

for (const f of ["app.js", "index.html", "fonts", "assets"]) {
  fs.rmSync(path.join(out, f), { recursive: true, force: true });
}
fs.mkdirSync(path.join(out, "fonts"), { recursive: true });
const assets = path.join(dist, "assets");
for (const entry of fs.readdirSync(assets, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile()) continue;
  const file = path.join(entry.parentPath, entry.name);
  const url = "/" + path.relative(dist, file).replaceAll("\\", "/");
  if (!js.includes(url)) continue;
  const font = entry.name.endsWith(".ttf");
  const name = `${font ? "fonts" : "assets"}/${entry.name.replace(/\.[0-9a-f]{32}(?=\.)/, "")}`;
  fs.mkdirSync(path.dirname(path.join(out, name)), { recursive: true });
  fs.copyFileSync(file, path.join(out, name));
  js = js.replaceAll(url, name);
}
for (const f of ["dm-sans-OFL.txt", "fraunces-OFL.txt"]) {
  fs.copyFileSync(path.join(app, "assets/fonts", f), path.join(out, "fonts", f));
}
fs.writeFileSync(path.join(out, "app.js"), js);
fs.copyFileSync(path.join(here, "index.html"), path.join(out, "index.html"));
fs.copyFileSync(path.join(app, "assets/favicon.png"), path.join(out, "icon.png"));

const left = [...new Set(js.match(/"\/assets\/[^"]*"/g) ?? [])];
if (left.length) throw new Error(`Still absolute: ${left.join(", ")}`);
console.log(`${out}: app.js ${Math.round(js.length / 1024)} KB`);
