// node typecheck.mjs <path to a paid-mcp-gate checkout with its npm packages installed>
import { spawnSync } from "node:child_process";
import { rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { upstreamFrom } from "./build.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const upstream = upstreamFrom(process.argv[2]).replaceAll("\\", "/");
const project = join(here, "tsconfig.checkout.json");
writeFileSync(
  project,
  JSON.stringify({
    extends: "./tsconfig.json",
    compilerOptions: {
      paths: { "@gate/*": [`${upstream}/src/*`], "@modelcontextprotocol/sdk/*": [`${upstream}/node_modules/@modelcontextprotocol/sdk/dist/esm/*`], zod: [`${upstream}/node_modules/zod`] },
    },
  }),
);
const tsc = createRequire(import.meta.url).resolve("typescript/bin/tsc");
const { status } = spawnSync(process.execPath, [tsc, "-p", project], { stdio: "inherit" });
rmSync(project);
process.exit(status ?? 1);
