// node build.mjs <path to a Hairpin checkout> [--work <folder>] [--out <folder>]
// Copies the client to a work folder, applies patches.mjs, exports it for the
// web and joins it with the stand-in server. The checkout is only read.
import { execSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { patches } from "./patches.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const option = (name, fallback) => {
  const i = args.indexOf(name);
  return i < 0 ? fallback : path.resolve(args.splice(i, 2)[1]);
};
const work = option("--work", path.join(os.tmpdir(), "hairpin-demo-build"));
const out = option("--out", path.join(here, "../../public/demos/hairpin"));
if (!args[0]) throw new Error("usage: node build.mjs <path to a Hairpin checkout> [--work <folder>] [--out <folder>]");
const client = path.join(path.resolve(args[0]), "client");

// .invalid never resolves, so a request that is not answered in the page cannot leave it.
const API_URL = "https://hairpin.invalid";
const BASE = "/HAIRPIN_BASE";

// 1. A clean copy of the client. Nothing else is taken, so no .env file can get in.
fs.mkdirSync(work, { recursive: true });
const lock = (dir) => (fs.existsSync(path.join(dir, "package-lock.json")) ? fs.readFileSync(path.join(dir, "package-lock.json"), "utf8") : "");
const installed = fs.existsSync(path.join(work, "node_modules")) && lock(work) === lock(client);
for (const name of ["app", "src", "assets", "app.json", "package.json", "package-lock.json", "tsconfig.json"]) {
  fs.rmSync(path.join(work, name), { recursive: true, force: true });
  fs.cpSync(path.join(client, name), path.join(work, name), { recursive: true });
}
const env = {
  ...process.env, CI: "1", NODE_ENV: "production", EXPO_NO_TELEMETRY: "1", EXPO_NO_DOTENV: "1", EXPO_OFFLINE: "1",
  EXPO_PUBLIC_API_URL: API_URL,
};
const run = (cmd) => execSync(cmd, { cwd: work, stdio: "inherit", env });
if (!installed) run("npm ci --include=dev --no-audit --no-fund");

// 2. Patches and app settings.
for (const { file, from, to } of patches) {
  const target = path.join(work, file);
  const text = fs.readFileSync(target, "utf8").replace(/\r\n/g, "\n");
  if (text.split(from).length !== 2) throw new Error(`patch does not fit ${file}: ${from}`);
  fs.writeFileSync(target, text.replace(from, () => to));
}
const config = JSON.parse(fs.readFileSync(path.join(work, "app.json"), "utf8"));
config.expo.experiments = { ...config.expo.experiments, baseUrl: BASE };
fs.writeFileSync(path.join(work, "app.json"), JSON.stringify(config, null, 2));

// 3. Export. The result is one script; the page around it is shell/index.html.
fs.rmSync(path.join(work, "dist"), { recursive: true, force: true });
run("npx --no-install expo export --platform web --output-dir dist --clear");
const js = fs.readdirSync(path.join(work, "dist"), { recursive: true }).map(String).filter((f) => f.endsWith(".js"));
if (js.length !== 1) throw new Error(`expected one script, got: ${js.join(", ")}`);

// The router needs its base path, which is only known in the browser. The other
// places are the addresses of expo-router's own icons (put in one flat folder,
// because git ignores anything called node_modules) and an unused copy of app.json.
const ICONS = "/assets/node_modules/expo-router/assets/";
const app = fs.readFileSync(path.join(work, "dist", js[0]), "utf8")
  .replaceAll(`"${BASE}"`, "globalThis.HAIRPIN_BASE")
  .replaceAll(`\\"${BASE}\\"`, '\\"\\"')
  .replace(new RegExp(`"${BASE}${ICONS}([^"]+)"`, "g"), (_, file) => JSON.stringify(`./icons/${path.posix.basename(file)}`));
if (!app.includes("globalThis.HAIRPIN_BASE") || app.includes(BASE)) {
  throw new Error("the base path was not replaced everywhere in the bundle");
}

fs.mkdirSync(path.join(out, "icons"), { recursive: true });
for (const file of fs.readdirSync(path.join(work, "dist", ICONS), { recursive: true }).map(String)) {
  if (file.endsWith(".png")) fs.copyFileSync(path.join(work, "dist", ICONS, file), path.join(out, "icons", path.basename(file)));
}
fs.writeFileSync(path.join(out, "app.js"), app.replace(/\n?\/\/# source(MappingURL|URL)=.*$/gm, ""));
fs.copyFileSync(path.join(here, "shell/index.html"), path.join(out, "index.html"));
fs.copyFileSync(path.join(client, "assets/favicon.png"), path.join(out, "favicon.png"));
await build({
  entryPoints: [path.join(here, "shell/main.ts")],
  outfile: path.join(out, "demo.js"),
  bundle: true, minify: true, format: "iife", target: "es2022", charset: "utf8",
  define: { API_URL: JSON.stringify(API_URL) },
});
for (const f of ["index.html", "app.js", "demo.js"]) console.log(f, fs.statSync(path.join(out, f)).size);
