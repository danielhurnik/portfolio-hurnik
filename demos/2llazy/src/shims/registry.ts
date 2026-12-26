/** The boards, answered from the invented postings. Upstream's pipeline reads them like the real ones. */
import { titleMatches } from "@/lib/jobs/sources/match";
import type { FetchContext, JobSource, Listing, RawJob } from "@/lib/jobs/sources/types";
import { POSTINGS, type Board, type Posting } from "../data/postings";

interface BoardStandIn {
  id: string;
  label: string;
  source: Board;
  answersAfterMs: number;
}

const BOARDS: BoardStandIn[] = [
  { id: "jobscz", label: "Jobs.cz", source: "JOBSCZ", answersAfterMs: 700 },
  { id: "startupjobs", label: "StartupJobs", source: "STARTUPJOBS", answersAfterMs: 3000 },
  { id: "cocuma", label: "Cocuma", source: "COCUMA", answersAfterMs: 1400 },
  { id: "jobstack", label: "Jobstack", source: "JOBSTACK", answersAfterMs: 1700 },
  { id: "nofluffjobs", label: "NoFluffJobs", source: "NOFLUFFJOBS", answersAfterMs: 1900 },
  { id: "skilleto", label: "Skilleto", source: "SKILLETO", answersAfterMs: 2200 },
  { id: "jooble", label: "Jooble", source: "JOOBLE", answersAfterMs: 2500 },
  { id: "ats", label: "Company careers", source: "ATS", answersAfterMs: 2600 },
  { id: "web", label: "Web search", source: "WEB", answersAfterMs: 2700 },
];
const DETAIL_MS = 90;

function pause(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => {
      clearTimeout(timer);
      resolve();
    });
  });
}

export function rawJobFor({ board, title, company, location, description, url, salary, workType, postedAt }: Posting): RawJob {
  return { title, company, location, description, url, source: board, salary, workType, postedAt };
}

function toSource({ id, label, source, answersAfterMs }: BoardStandIn): JobSource {
  const postings = POSTINGS.filter((posting) => posting.board === source && !posting.isGone);
  return {
    id,
    label,
    source,
    countries: ["CZ"],
    async *list({ request, signal }: FetchContext): AsyncIterable<Listing[]> {
      await pause(answersAfterMs, signal);
      const page = postings.filter((posting) => titleMatches(posting.title, request));
      if (page.length > 0) yield page.map(({ url, title, company }) => ({ url, title, company }));
    },
    async detail(listing, { signal }) {
      await pause(DETAIL_MS, signal);
      const posting = postings.find((candidate) => candidate.url === listing.url);
      return posting ? rawJobFor(posting) : null;
    },
  };
}

const SOURCES = BOARDS.map(toSource);

export const sourcesFor = () => ({ sources: SOURCES, skipped: [] as string[] });
export const sourceLabels = () => new Map(SOURCES.map((source) => [source.source, source.label]));
