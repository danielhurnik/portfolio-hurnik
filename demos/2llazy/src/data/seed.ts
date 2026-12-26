/** Fills the in-memory database: postings from earlier searches, a CV, and eight weeks of applications. */
import { heuristicProfile } from "@/lib/jobs/profile";
import { normalizeJob } from "@/lib/jobs/normalize";
import { upsertJob } from "@/lib/jobs/repo";
import { MS_PER_DAY } from "@/lib/time";
import type { AppStatus } from "@/types";
import { prisma } from "../shims/prisma";
import { rawJobFor } from "../shims/registry";
import { POSTINGS, type Board } from "./postings";
import { CV_FILE_NAME, CV_TEXT, USER } from "./user";

interface SeedApplication {
  title: string;
  company: string;
  board: Board;
  status: AppStatus;
  /** Days since it was tracked. */
  tracked: number;
  notes?: string;
  /** Working days from today, and the hour. */
  interview?: { inDays: number; hour: number; minutes: number; notes: string };
}

const APPLICATIONS: SeedApplication[] = [
  { title: "Senior React developer", company: "Papírový Drak Studio", board: "COCUMA", status: "PENDING", tracked: 0 },
  { title: "Backend developer (Node.js)", company: "Borůvka Pay", board: "STARTUPJOBS", status: "PENDING", tracked: 1,
    notes: "Ask whether the role includes any frontend work." },
  { title: "React developer", company: "Tramvaj 99", board: "JOBSCZ", status: "APPLIED", tracked: 2 },
  { title: "React developer", company: "Mlhovina Labs", board: "NOFLUFFJOBS", status: "INTERVIEW", tracked: 3,
    interview: { inDays: 2, hour: 10, minutes: 45, notes: "Video call, first round" } },
  { title: "React vývojář/ka", company: "Sedmikráska Systems", board: "JOBSCZ", status: "INTERVIEW", tracked: 5,
    notes: "Two days a week in Brno. Check the train times.",
    interview: { inDays: 5, hour: 14, minutes: 60, notes: "In the office, bring questions about the team" } },
  { title: "Frontend developer", company: "Hvězdný Šnek", board: "ATS", status: "APPLIED", tracked: 8 },
  { title: "Software engineer", company: "Jezevec Logistics", board: "ATS", status: "APPLIED", tracked: 6 },
  { title: "Vue.js developer", company: "Kapradí Health", board: "JOBSCZ", status: "OFFER", tracked: 22,
    notes: "Offer valid for two weeks.",
    interview: { inDays: -6, hour: 9, minutes: 60, notes: "Second round, went well" } },
  { title: "Python developer", company: "Hrnečku Vař Apps", board: "COCUMA", status: "REJECTED", tracked: 17,
    notes: "They wanted more Python." },
  { title: "Full-stack developer", company: "Datový Rybník", board: "JOBSTACK", status: "INTERVIEW", tracked: 13,
    interview: { inDays: -2, hour: 13, minutes: 90, notes: "Code review together, waiting for the result" } },
  { title: "Frontend programátor/ka", company: "Severní Vydra", board: "JOBSCZ", status: "REJECTED", tracked: 27 },
  { title: "Angular developer", company: "Zubr v Cloudu", board: "JOOBLE", status: "APPLIED", tracked: 33 },
  { title: "PHP developer (Symfony)", company: "Kolovrat Online", board: "WEB", status: "REJECTED", tracked: 38 },
  { title: "JavaScript developer", company: "Plechová Kavka", board: "WEB", status: "REJECTED", tracked: 45 },
  { title: "Test engineer", company: "Hvězdný Šnek", board: "STARTUPJOBS", status: "APPLIED", tracked: 40 },
];

/** The same job as an application above, saved from another board: pressing Track on it is refused. */
const SAVED: Array<Pick<SeedApplication, "title" | "company" | "board">> = [
  { title: "React developer", company: "Tramvaj 99", board: "STARTUPJOBS" },
  { title: "React Native developer", company: "Papírový Drak Studio", board: "COCUMA" },
  { title: "React developer", company: "Mlhovina Labs", board: "NOFLUFFJOBS" },
];

const EVENTS = [
  { title: "Practise interview questions", inDays: 1, hour: 18, minutes: 60, notes: "TypeScript generics, React rendering" },
  { title: "Update the CV", inDays: -4, hour: 17, minutes: 45, notes: "" },
  { title: "Call with a recruiter", inDays: -9, hour: 11, minutes: 30, notes: "Salary range and start date" },
  { title: "Reply to the offer", inDays: 7, hour: 9, minutes: 30, notes: "Kapradí Health" },
];

const SATURDAY = 6;
const SUNDAY = 0;

const daysAgo = (days: number) => new Date(Date.now() - days * MS_PER_DAY);

/** A time relative to today that never falls on a weekend. */
function workdayAt(inDays: number, hour: number): Date {
  const step = inDays < 0 ? -1 : 1;
  const date = new Date();
  date.setHours(hour, 0, 0, 0);
  for (let left = Math.abs(inDays); left > 0; ) {
    date.setDate(date.getDate() + step);
    if (date.getDay() !== SATURDAY && date.getDay() !== SUNDAY) left--;
  }
  return date;
}

async function seedPostings(): Promise<(wanted: Pick<SeedApplication, "title" | "company" | "board">) => string> {
  const idByKey = new Map<string, string>();
  const keyOf = (title: string, company: string, board: Board) => [title, company, board].join("|");
  for (const posting of POSTINGS) {
    if (!posting.storedAt) continue;
    const { id } = await upsertJob(normalizeJob(rawJobFor(posting), "CZ"));
    await prisma.jobPosting.update({ where: { id }, data: { scrapedAt: posting.storedAt, firstSeenAt: posting.storedAt } });
    idByKey.set(keyOf(posting.title, posting.company, posting.board), id);
  }
  return ({ title, company, board }) => {
    const id = idByKey.get(keyOf(title, company, board));
    if (!id) throw new Error(`No stored posting for ${title}, ${company}, ${board}`);
    return id;
  };
}

async function seedApplications(jobIdOf: Awaited<ReturnType<typeof seedPostings>>): Promise<void> {
  for (const { status, tracked, notes, interview, ...job } of APPLICATIONS) {
    const createdAt = daysAgo(tracked);
    const application = await prisma.application.create({
      data: {
        userId: USER.id, jobId: jobIdOf(job), status, notes: notes ?? null, createdAt,
        appliedAt: status === "PENDING" ? null : createdAt,
      },
    });
    if (!interview) continue;
    await prisma.interview.create({
      data: {
        applicationId: application.id, scheduledAt: workdayAt(interview.inDays, interview.hour),
        durationMinutes: interview.minutes, notes: interview.notes,
      },
    });
  }
}

export async function seedDatabase(): Promise<void> {
  const cv = new TextEncoder().encode(CV_TEXT);
  await prisma.user.create({ data: { ...USER } });
  await prisma.userProfile.create({
    data: {
      userId: USER.id, name: USER.name, email: USER.email, country: "CZ", city: USER.city, googleCalendarSync: false,
      searchProfile: heuristicProfile(CV_TEXT, "CZ"), searchProfileUpdatedAt: new Date(),
    },
  });
  await prisma.cvDocument.create({
    data: { userId: USER.id, originalName: CV_FILE_NAME, data: cv, size: cv.length, uploadedAt: daysAgo(30) },
  });

  const jobIdOf = await seedPostings();
  await seedApplications(jobIdOf);
  for (const job of SAVED) await prisma.userFavourite.create({ data: { userId: USER.id, jobId: jobIdOf(job) } });
  for (const { inDays, hour, minutes, ...event } of EVENTS) {
    await prisma.calendarEvent.create({
      data: { ...event, userId: USER.id, durationMinutes: minutes, scheduledAt: workdayAt(inDays, hour), notes: event.notes || null },
    });
  }
}
