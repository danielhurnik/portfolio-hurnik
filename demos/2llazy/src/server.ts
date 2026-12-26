/** Answers the page's own /api requests in the page. Nothing else is ever fetched. */
import { POST as postScrape } from "@/app/api/scrape/route";
import { resolvers } from "@/graphql/resolvers";
import { USER } from "./data/user";

type Handler = (request: Request) => Promise<Response> | Response;

const API_PREFIX = "/api/";
const NO_BROWSER = "Not available in this demo: filling in a form needs a real browser window on your computer.";

const json = (body: unknown, status = 200) => Response.json(body, { status });

let searchNumber = 0;

/**
 * Upstream's own route handler. It allows one search per client in ten seconds to protect the boards.
 * No board is contacted here, so every search counts as a new client.
 */
const scrape: Handler = async (request) => {
  request.headers.set("x-forwarded-for", `demo-${++searchNumber}`);
  const response = await postScrape(request as unknown as Parameters<typeof postScrape>[0]);
  const body = response.body?.pipeThrough(new TransformStream<Uint8Array, Uint8Array>(), { signal: request.signal });
  return new Response(body, response);
};

/** The page sends one GraphQL mutation. It goes straight to upstream's resolver, without Apollo Server in between. */
const graphql: Handler = async (request) => {
  const { query, variables } = (await request.json()) as { query: string; variables: { jobId: string } };
  if (!query.includes("toggleFavourite(")) return json({ errors: [{ message: "Not available in this demo" }] });
  const { id, favourited } = await resolvers.Mutation.toggleFavourite(null, variables, { userId: USER.id }) as unknown as
    { id: string; favourited: boolean };
  return json({ data: { toggleFavourite: { id, favourited } } });
};

const HANDLERS: Record<string, Handler> = {
  "/api/scrape": scrape,
  "/api/graphql": graphql,
  "/api/apply/signin": (request) => (request.method === "GET" ? json({ hosts: [] }) : json({ error: NO_BROWSER }, 501)),
};

export function answerApiInPage(): void {
  window.fetch = async (input, init) => {
    const target = input instanceof Request ? input.url : String(input);
    if (!target.startsWith(API_PREFIX)) throw new TypeError(`The demo does not use the network (${target})`);
    const { signal } = init ?? {};
    signal?.throwIfAborted();
    const handler = HANDLERS[target];
    if (!handler) return json({ error: NO_BROWSER }, 501);
    return handler(new Request(new URL(target, window.location.origin), init));
  };
}
