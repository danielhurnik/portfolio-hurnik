// node build.mjs <path to a paid-mcp-gate checkout with its npm packages installed> [output folder]
import { readFileSync, readdirSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const here = dirname(fileURLToPath(import.meta.url));

/** Resolves "@gate/..." to the checkout and swaps the parts that need a server. */
export function gatePlugin(upstream, { memoryStore = true } = {}) {
  const src = join(upstream, "src");
  return {
    name: "paid-mcp-gate",
    setup(b) {
      b.onResolve({ filter: /^@gate\// }, ({ path }) => ({ path: join(src, path.slice("@gate/".length)) }));
      if (!memoryStore) return;
      b.onResolve({ filter: /^\.\/store\.ts$/ }, ({ importer }) =>
        dirname(importer) === src ? { path: join(here, "src/memory-store.ts") } : undefined,
      );
      b.onResolve({ filter: /^node:(fs|path)$/ }, ({ path }) => ({ path: join(here, `shims/${path.slice(5)}.ts`) }));
      b.onResolve({ filter: /^virtual:knowledge-base$/ }, ({ path }) => ({ path, namespace: "kb" }));
      b.onLoad({ filter: /.*/, namespace: "kb" }, async () => {
        const { config, files } = await knowledgeBase(upstream);
        return { contents: `export const config = ${JSON.stringify(config)}; export const files = ${JSON.stringify(files)};` };
      });
    },
  };
}

/** The bundled example, its config checked by the project's own schema. */
export async function knowledgeBase(upstream) {
  const example = join(upstream, "examples/tarnwick");
  const { outputFiles } = await build({ entryPoints: [join(upstream, "src/config.ts")], bundle: true, write: false, format: "esm", platform: "node" });
  const { parseConfig } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString("base64")}`);
  const config = parseConfig(JSON.parse(readFileSync(join(example, "gate.config.json"), "utf8")));
  const files = {};
  for (const entry of readdirSync(join(example, "kb"), { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const path = join(entry.parentPath, entry.name);
    files[relative(example, path).replaceAll("\\", "/")] = readFileSync(path, "utf8").replaceAll("\r\n", "\n");
  }
  return { config, files };
}

export function upstreamFrom(argument) {
  if (!argument) {
    console.error("Give the path to a paid-mcp-gate checkout, for example: npm run build -- ../../../paid-mcp-gate");
    process.exit(1);
  }
  return resolve(argument);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const upstream = upstreamFrom(process.argv[2]);
  const out = resolve(process.argv[3] ?? join(here, "../../public/demos/paid-mcp-gate"));
  mkdirSync(out, { recursive: true });
  for (const name of ["demo.js", "demo.css", "index.html"]) rmSync(join(out, name), { force: true });
  await build({
    entryPoints: { demo: join(here, "src/main.ts") },
    outdir: out,
    bundle: true,
    minify: true,
    format: "iife",
    target: "es2022",
    legalComments: "none",
    nodePaths: [join(upstream, "node_modules")],
    plugins: [gatePlugin(upstream)],
    logLevel: "info",
  });
  writeFileSync(join(out, "index.html"), readFileSync(join(here, "src/index.html"), "utf8"));
}
