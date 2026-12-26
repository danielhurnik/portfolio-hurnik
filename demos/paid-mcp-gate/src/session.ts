// One visit to the demo: the publisher's gate and ledger, the buyer's key, and
// real MCP calls between the two.
//
// The project answers MCP over HTTP with one server per request, bound to the
// caller behind the API key. This does the same with the SDK's in-memory
// transport in place of HTTP.

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import type { JSONRPCMessage } from "@modelcontextprotocol/sdk/types.js";
import { Gate, type GateError } from "@gate/gate.ts";
import { loadMarkdownDirectory } from "@gate/knowledge/markdown.ts";
import { createMcpServer } from "@gate/mcp.ts";
import { usdToMicros } from "@gate/money.ts";
import type { Account, Stats, Store as SqliteStore } from "@gate/store.ts";
import { config } from "virtual:knowledge-base";
import { Store } from "./memory-store.ts";

export const CREDIT_USD = 2;
export const DAILY_CAP_USD = 3;
export const ACCOUNT_NAME = "Your agent";

export type Args = Record<string, unknown>;
export type Outcome<T> = { ok: true; value: T } | { ok: false; error: GateError };
export type Call<T> = { outcome: Outcome<T>; request: JSONRPCMessage; response: JSONRPCMessage; before: Stats; after: Stats };

const DAY_MS = 86_400_000;

export class Session {
  readonly store = new Store();
  readonly gate: Gate;
  key?: string;
  private daysSkipped = 0;

  constructor() {
    this.gate = new Gate({
      config,
      documents: loadMarkdownDirectory("kb"),
      store: this.store as unknown as SqliteStore,
      now: this.now,
    });
  }

  now = (): Date => new Date(Date.now() + this.daysSkipped * DAY_MS);

  stats(): Stats {
    return this.store.stats(this.now());
  }

  account(): Account | undefined {
    return this.key ? this.store.authenticate(this.key) : undefined;
  }

  /** What `pmg account create --credit --daily-cap` does in the project's CLI. */
  openAccount(): { account: Account; prefix: string } {
    const now = this.now();
    const { id } = this.store.createAccount({ name: ACCOUNT_NAME, dailyCapMicros: usdToMicros(DAILY_CAP_USD), now });
    const { key, prefix } = this.store.createApiKey(id, "default", now);
    this.store.addCredit(id, usdToMicros(CREDIT_USD), "initial credit", now);
    this.key = key;
    return { account: this.account()!, prefix };
  }

  /** `pmg credit add` */
  topUp(): Account {
    this.store.addCredit(this.account()!.id, usdToMicros(CREDIT_USD), "top-up", this.now());
    return this.account()!;
  }

  skipDay(): void {
    this.daysSkipped += 1;
  }

  async listTools(): Promise<Array<{ name: string; title?: string }>> {
    const { client } = await this.connect();
    const { tools } = await client.listTools();
    await client.close();
    return tools;
  }

  async call<T>(name: string, args: Args): Promise<Call<T>> {
    const before = this.stats();
    const { client, messages } = await this.connect();
    const result = await client.callTool({ name, arguments: args });
    await client.close();
    const request = messages.find((m) => "method" in m && m.method === "tools/call")!;
    const response = messages.at(-1)!;
    return { outcome: toOutcome<T>(result), request, response, before, after: this.stats() };
  }

  private async connect() {
    const messages: JSONRPCMessage[] = [];
    const [agentSide, gateSide] = InMemoryTransport.createLinkedPair();
    for (const side of [agentSide, gateSide]) {
      const send = side.send.bind(side);
      side.send = (message, options) => {
        messages.push(message);
        return send(message, options);
      };
    }
    const server = createMcpServer(this.gate, { account: this.account() });
    const client = new Client({ name: "demo-visitor", version: "1.0.0" });
    await server.connect(gateSide);
    await client.connect(agentSide);
    return { client, messages };
  }
}

function toOutcome<T>(result: Awaited<ReturnType<Client["callTool"]>>): Outcome<T> {
  if (!result.isError) return { ok: true, value: result.structuredContent as T };
  if (result.structuredContent) return { ok: false, error: result.structuredContent as GateError };
  // The SDK itself refuses arguments that do not fit the tool's schema.
  const text = (result.content as Array<{ text?: string }>)[0]?.text ?? "The call failed.";
  return { ok: false, error: { error: "invalid_arguments" as GateError["error"], message: text } };
}
