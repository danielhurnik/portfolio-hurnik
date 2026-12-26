import { existsSync, rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig, normalizePath } from "vite";

const here = path.dirname(fileURLToPath(import.meta.url));
const upstream = process.env.TWOLLAZY_DIR;
if (!upstream || !existsSync(path.join(upstream, "src/lib/jobs/pipeline.ts"))) {
  throw new Error("Set TWOLLAZY_DIR to a checkout of https://github.com/danielhurnik/2LLazy (see README.md)");
}
const upstreamSrc = path.join(path.resolve(upstream), "src");
const outDir = process.env.OUT_DIR ? path.resolve(process.env.OUT_DIR) : path.resolve(here, "../../public/demos/2llazy");
const shim = (file) => normalizePath(path.join(here, "src/shims", file));

/** Packages that only exist on a server or inside Next.js. */
const PACKAGES = {
  "next/link": shim("next-link.tsx"),
  "next/navigation": shim("next-navigation.ts"),
  "next/dynamic": shim("next-dynamic.tsx"),
  "next/cache": shim("next-cache.ts"),
  "next-auth/react": shim("next-auth-react.tsx"),
  "@prisma/client": shim("prisma-client.ts"),
  "pdf-parse": shim("pdf-parse.ts"),
  crypto: shim("crypto.ts"),
  path: shim("path.ts"),
};

/** Upstream modules that talk to the database, a login, a job board or another program. */
const MODULES = {
  "auth.ts": shim("auth.ts"),
  "lib/prisma.ts": shim("prisma.ts"),
  "lib/ollama.ts": shim("ollama.ts"),
  "lib/googleCalendar.ts": shim("google-calendar.ts"),
  "lib/jobs/registry.ts": shim("registry.ts"),
  "app/settings/_components/GoogleCalendarCard.tsx": shim("GoogleCalendarCard.tsx"),
};
const MODULE_BY_FILE = new Map(
  Object.entries(MODULES).map(([file, target]) => [normalizePath(path.join(upstreamSrc, file)), target]),
);
const APPLICATION_CARD = normalizePath(path.join(upstreamSrc, "components/dashboard/ApplicationCard.tsx"));

function standIns() {
  return {
    name: "2llazy-stand-ins",
    enforce: "pre",
    async resolveId(source, importer, options) {
      if (Object.hasOwn(PACKAGES, source)) return PACKAGES[source];
      if (source === "./AutoApplyPanel" && importer && normalizePath(importer) === APPLICATION_CARD) {
        return shim("AutoApplyPanel.tsx");
      }
      const target = source.startsWith("@/") ? path.join(upstreamSrc, source.slice(2)) : source;
      if (target === source && !source.startsWith(".")) return null;
      const resolved = await this.resolve(target, importer, { ...options, skipSelf: true });
      return resolved ? (MODULE_BY_FILE.get(normalizePath(resolved.id)) ?? resolved) : null;
    },
  };
}

/** Upstream's calendar columns widen with their entries and leave the weekday labels behind. Equal columns fix that. */
function equalCalendarColumns() {
  return {
    name: "equal-calendar-columns",
    enforce: "pre",
    transform(code, id) {
      if (!normalizePath(id).endsWith("/interviews/_components/CalendarGrid.tsx")) return null;
      return { code: code.replace("repeat(${DAYS_PER_WEEK}, 1fr)", "repeat(${DAYS_PER_WEEK}, minmax(0, 1fr))"), map: null };
    },
  };
}

/** Clears the old bundle and leaves preview.webp alone. */
function cleanAssets() {
  return {
    name: "clean-assets",
    apply: "build",
    buildStart() {
      rmSync(path.join(outDir, "assets"), { recursive: true, force: true });
    },
  };
}

export default defineConfig({
  root: here,
  base: "./",
  plugins: [standIns(), equalCalendarColumns(), react(), cleanAssets()],
  define: {
    "process.env.OLLAMA_MODEL": "undefined",
    "process.env.OLLAMA_EMBED_MODEL": "undefined",
  },
  resolve: {
    dedupe: [
      "react", "react-dom", "@mui/material", "@mui/icons-material", "@emotion/react", "@emotion/styled",
      "dayjs", "graphql", "recharts", "zod",
    ],
  },
  server: { fs: { allow: [here, path.resolve(upstream)] } },
  build: {
    outDir,
    emptyOutDir: false,
    sourcemap: false,
    target: "es2022",
    modulePreload: { polyfill: false },
    chunkSizeWarningLimit: 900,
  },
});
