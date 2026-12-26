declare module "virtual:knowledge-base" {
  import type { GateConfig } from "@gate/config.ts";
  /** examples/tarnwick/gate.config.json after the project's own schema has checked it and filled in defaults. */
  export const config: GateConfig;
  /** examples/tarnwick/kb, path to file content. */
  export const files: Record<string, string>;
}
