# 2LLazy in the browser

A static build of [2LLazy](https://github.com/danielhurnik/2LLazy), the job-search and application tracker, that runs
without a server, a database or an account. The result is in `public/demos/2llazy/`.

## Build

You need Node.js 22 and a checkout of 2LLazy. Nothing is installed or written in the checkout.

```bash
git clone https://github.com/danielhurnik/2LLazy ../2LLazy
cd demos/2llazy
npm install
TWOLLAZY_DIR=../../../2LLazy npm run build
```

In PowerShell set the variable first: `$env:TWOLLAZY_DIR = "..."`. `OUT_DIR` changes where the build goes.
`preview.webp` in the output folder is a screenshot and the build leaves it alone.
The current build was made from commit `37afeb3`.

## What is real

- The screens, the theme and the page code: search, saved jobs, dashboard, interviews, stats, settings.
- The search: upstream's `/api/scrape` handler and `src/lib/jobs/pipeline.ts`, with its events, normalising, scoring,
  reasons, thresholds and cross-listing.
- The ranker that learns from saved, tracked and hidden jobs, trained in the page.
- The search profile, read from a made-up CV by upstream's own parser.
- The server actions and database queries, run against arrays in memory.

## What is replaced

| Upstream | Here |
|---|---|
| Prisma and PostgreSQL | `src/shims/prisma.ts`, the few operations the app uses, in memory |
| Job boards and scrapers | `src/shims/registry.ts`, which answers from `src/data/postings.ts` after a short delay |
| Next.js router, links, headers, cache | `src/shims/next-*.ts(x)` and a small hash router |
| `next/font/google` | The same fonts (Arimo, Cousine, Tinos) from `@fontsource`, served from the demo's own folder |
| Login | One made-up user, always signed in |
| Apollo Server | The one mutation the page sends goes straight to upstream's resolver |
| Ollama | Always "not installed", which upstream supports |
| Google Calendar, filling in application forms | Marked as not available |
| PDF text extraction | Not available. A `.txt` CV works |

Some details differ from the app: the limit of one search per ten seconds is off, a quick tap on a match score opens
the reasons, the first search starts by itself, a message above the list scrolls into view, and its button stays inside
it on a phone.

The fonts are under the SIL Open Font License. Its text is in `assets/font-licences.txt` next to the bundle.

## The data

46 invented jobs, 12 of them also listed on other boards in an earlier month. Upstream does not merge copies: each board's
copy keeps its own card for 30 days. The older copies here are past that, so they show as "also on" and stop a second
application for the same job.

Every company, posting and person is invented. The hosts end in `example.com`, and the page sends no requests except
for its own files. All dates are counted from today, so the demo does not age.
