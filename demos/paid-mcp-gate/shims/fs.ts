// Just enough of node:fs for paid-mcp-gate's Markdown loader, reading from the
// files that build.mjs put into the bundle.
import { files } from "virtual:knowledge-base";

export function readdirSync(dir: string, _options: { withFileTypes: true }) {
  const names = new Map<string, boolean>();
  for (const path of Object.keys(files)) {
    if (!path.startsWith(`${dir}/`)) continue;
    const [name, ...deeper] = path.slice(dir.length + 1).split("/");
    names.set(name!, deeper.length > 0);
  }
  return [...names].map(([name, isFolder]) => ({ name, isDirectory: () => isFolder, isFile: () => !isFolder }));
}

export function readFileSync(path: string): string {
  return files[path]!;
}
