/**
 * Every company and every posting here is invented for the demo. No real employer or ad was used as a model.
 * Hosts end in example.com, a name reserved for examples, so no link leads to a real site.
 */
import { MS_PER_DAY, MS_PER_HOUR } from "@/lib/time";

export type Board =
  | "JOBSCZ" | "STARTUPJOBS" | "COCUMA" | "JOBSTACK" | "NOFLUFFJOBS" | "SKILLETO" | "JOOBLE" | "ATS" | "WEB";

interface Draft {
  board: Board;
  /** Other boards that listed the same job in an earlier month. */
  earlierOn?: Board[];
  title: string;
  company: string;
  location: string;
  workType?: "Remote" | "Hybrid" | "Onsite";
  salary?: string;
  /** Days since it was posted. */
  posted: number;
  /** Days since an earlier search stored it. Leave out for one that the next search finds first. */
  stored?: number;
  /** Stored earlier, but its board no longer lists it. */
  isGone?: true;
  text: string;
}

export interface Posting extends Omit<Draft, "earlierOn" | "text" | "posted" | "stored"> {
  board: Board;
  url: string;
  description: string;
  postedAt: Date;
  storedAt: Date | null;
}

const DRAFTS: Draft[] = [
  // Frontend
  {
    board: "STARTUPJOBS", earlierOn: ["JOBSCZ"], title: "React developer", company: "Tramvaj 99", location: "Praha", workType: "Hybrid",
    salary: "75 000 - 95 000 Kč / měsíc", posted: 2, stored: 2,
    text: "Trip planner for a made-up city. React, TypeScript and CSS frontend.",
  },
  {
    board: "COCUMA", title: "Senior React developer", company: "Papírový Drak Studio", location: "Praha", workType: "Hybrid",
    salary: "100 000 - 130 000 Kč / měsíc", posted: 5, stored: 4,
    text: "A small product studio is looking for someone to lead the frontend of a drawing tool. React, TypeScript, CSS animations and a component library that five projects share. You will set the technical direction and help two junior colleagues grow.",
  },
  {
    board: "STARTUPJOBS", earlierOn: ["JOBSTACK"], title: "Frontend developer (React)", company: "Kvantový Knedlík", location: "Praha", workType: "Hybrid",
    salary: "70 000 - 90 000 Kč / měsíc", posted: 9,
    text: "Our kitchen planning app has more users than we planned for. Help us split a large React app into parts and write them in TypeScript, one screen at a time.",
  },
  {
    board: "JOBSCZ", title: "React vývojář/ka", company: "Sedmikráska Systems", location: "Brno", workType: "Hybrid",
    salary: "65 000 - 85 000 Kč / měsíc", posted: 6, stored: 5,
    text: "Hledáme kolegu nebo kolegyni k vývoji portálu pro smyšlené zahradnictví. Pracujeme v Reactu a TypeScriptu, stav řešíme přes React Query a design máme ve Figmě. Do kanceláře chodíme dva dny v týdnu.",
  },
  {
    board: "NOFLUFFJOBS", title: "React developer", company: "Mlhovina Labs", location: "Remote", workType: "Remote",
    salary: "3 200 - 4 100 EUR / month", posted: 3, stored: 3,
    text: "Fully remote team of nine people in three time zones. We are rewriting an internal dashboard from Angular to React and TypeScript. You will write components, cover them with Jest and Cypress and ship behind feature flags.",
  },
  {
    board: "SKILLETO", title: "Junior frontend developer", company: "Rychlá Želva", location: "Praha", workType: "Onsite",
    salary: "42 000 - 55 000 Kč / měsíc", posted: 11,
    text: "First job in the field? You will learn React step by step, start with small fixes in HTML and CSS and have a mentor at the next desk. Knowledge of JavaScript and Git is enough to begin.",
  },
  {
    board: "ATS", title: "Frontend developer", company: "Hvězdný Šnek", location: "Ostrava", workType: "Hybrid",
    salary: "60 000 - 80 000 Kč / měsíc", posted: 9, stored: 8,
    text: "Hvězdný Šnek makes slow games for patient people. We need a frontend developer for the shop and the player profiles. Vue 3 today, TypeScript everywhere, and a design system you can help to shape.",
  },
  {
    board: "JOBSCZ", earlierOn: ["JOOBLE"], title: "Vue.js developer", company: "Kapradí Health", location: "Brno", workType: "Hybrid",
    salary: "70 000 - 88 000 Kč / měsíc", posted: 24, stored: 23,
    text: "We maintain an appointment system for an invented chain of clinics. Vue 3 with the Composition API, Pinia, Nuxt and a REST API. Accessibility is part of every review.",
  },
  {
    board: "JOOBLE", title: "Angular developer", company: "Zubr v Cloudu", location: "Plzeň", workType: "Hybrid",
    posted: 35, stored: 34,
    text: "Internal tools for warehouses, written in Angular and TypeScript with RxJS and NgRx. You will work with testers and with the people who use the tools every day.",
  },
  {
    board: "COCUMA", title: "UI developer", company: "Borůvka Pay", location: "Praha", workType: "Remote",
    salary: "80 000 - 100 000 Kč / měsíc", posted: 7,
    text: "Turn designs from Figma into a component library. React, TypeScript, CSS, Storybook and a lot of care for keyboard users and screen readers.",
  },
  {
    board: "STARTUPJOBS", title: "Next.js developer", company: "Lesní Router", location: "Remote", workType: "Remote",
    salary: "90 000 - 115 000 Kč / měsíc", posted: 2,
    text: "We run a marketplace for hiking trips to places that do not exist. The site is Next.js with React Server Components, PostgreSQL behind GraphQL and tests in Playwright. You will work on search and on page speed.",
  },
  {
    board: "WEB", title: "JavaScript developer", company: "Plechová Kavka", location: "Liberec", workType: "Onsite",
    salary: "50 000 - 68 000 Kč / měsíc", posted: 47, stored: 45,
    text: "Websites and small web apps for local clubs. JavaScript, HTML, CSS, a bit of PHP and WordPress. Part of the work is talking to clients and explaining things in plain words.",
  },
  {
    board: "JOBSCZ", title: "Frontend programátor/ka", company: "Severní Vydra", location: "Hradec Králové", workType: "Hybrid",
    salary: "55 000 - 75 000 Kč / měsíc", posted: 28, stored: 27,
    text: "Vyvíjíme aplikaci pro správu lodí na vymyšleném jezeře. Budete psát v TypeScriptu a Svelte, napojovat REST API a ladit výkon na tabletech.",
  },

  // Fullstack
  {
    board: "STARTUPJOBS", earlierOn: ["COCUMA", "JOBSCZ"], title: "Fullstack developer (React, Node.js)", company: "Veverka a Kód", location: "Praha", workType: "Hybrid",
    salary: "85 000 - 110 000 Kč / měsíc", posted: 3,
    text: "One team, one product, no hand-offs. You take a feature from the database to the button: React and TypeScript in front, Node.js with NestJS and PostgreSQL behind, Docker and GitLab CI around it.",
  },
  {
    board: "JOBSTACK", title: "Full-stack developer", company: "Datový Rybník", location: "Olomouc", workType: "Hybrid",
    salary: "70 000 - 95 000 Kč / měsíc", posted: 14, stored: 13,
    text: "Reporting for imaginary fish farms. Python with Django on the server, React on the client, PostgreSQL and a little AWS. We release on Tuesdays and nobody works on Friday evenings.",
  },
  {
    board: "ATS", title: "Software engineer", company: "Jezevec Logistics", location: "Brno", workType: "Hybrid",
    salary: "90 000 - 120 000 Kč / měsíc", posted: 6, stored: 6,
    text: "Route planning for vans. Services in Go and Java, a React frontend, Kafka between them and Kubernetes underneath. You will spend about half of your time on the backend and design APIs with others.",
  },
  {
    board: "WEB", title: "PHP developer (Symfony)", company: "Kolovrat Online", location: "Pardubice", workType: "Hybrid",
    salary: "60 000 - 80 000 Kč / měsíc", posted: 40, stored: 38,
    text: "E-shops for craftspeople in a fairy-tale town. PHP with Symfony, MySQL, Redis and Elasticsearch, a bit of Vue in the admin. We are moving the tests to CI and would like help with that.",
  },

  // Backend
  {
    board: "JOBSCZ", earlierOn: ["JOBSTACK"], title: "Java backend developer", company: "Zubr v Cloudu", location: "Praha", workType: "Hybrid",
    salary: "95 000 - 125 000 Kč / měsíc", posted: 1,
    text: "Microservices in Java and Spring Boot, REST APIs, PostgreSQL and Kafka. Everything runs in Kubernetes on AWS. You will join a team of six that looks after orders and stock.",
  },
  {
    board: "NOFLUFFJOBS", title: "Senior Java developer", company: "Mlhovina Labs", location: "Remote", workType: "Remote",
    salary: "4 500 - 5 800 EUR / month", posted: 5, stored: 5,
    text: "Backend for a weather service that forecasts invented weather. Java, Spring, gRPC and Redis, high traffic in the morning and quiet nights. System design and mentoring are part of the role.",
  },
  {
    board: "JOBSCZ", title: "Programátor/ka v Javě", company: "Pátá Kapka", location: "Ostrava", workType: "Onsite",
    salary: "60 000 - 85 000 Kč / měsíc", posted: 10, stored: 9,
    text: "Rozvíjíme systém pro měření vody ve smyšleném městě. Java, Spring, SQL a Docker. Čeká vás čistý kód, rozumné termíny a kancelář s výhledem na haldu.",
  },
  {
    board: "STARTUPJOBS", title: "Backend developer (Node.js)", company: "Borůvka Pay", location: "Praha", workType: "Hybrid",
    salary: "85 000 - 105 000 Kč / měsíc", posted: 12, stored: 11,
    text: "Payments between people who do not exist, handled as if they did. Node.js, TypeScript and NestJS, PostgreSQL, message queues and very careful tests. You will design REST APIs used by three other teams.",
  },
  {
    board: "COCUMA", earlierOn: ["STARTUPJOBS"], title: "Python developer", company: "Hrnečku Vař Apps", location: "Brno", workType: "Hybrid",
    salary: "75 000 - 95 000 Kč / měsíc", posted: 18, stored: 17,
    text: "Recipes that scale themselves. FastAPI, PostgreSQL and Redis, background jobs and a public API. We care about small pull requests and good names.",
  },
  {
    board: "JOBSCZ", earlierOn: ["SKILLETO"], title: "Python developer", company: "Bílá Sova Research", location: "Praha", workType: "Hybrid",
    salary: "80 000 - 105 000 Kč / měsíc", posted: 3,
    text: "Tools for people who count owls at night. Python with Django and FastAPI, PostgreSQL, Docker and a REST API that the field app relies on. You will also help scientists turn their scripts into something that runs every day.",
  },
  {
    board: "ATS", title: "PHP developer", company: "Sedmikráska Systems", location: "Praha", workType: "Hybrid",
    salary: "70 000 - 92 000 Kč / měsíc", posted: 4,
    text: "Order system for a flower shop that sells only daisies. PHP with Laravel, MySQL and Redis, REST APIs for suppliers and tests in CI. Old code is replaced in small steps, one screen at a time.",
  },
  {
    board: "ATS", title: "Backend engineer (Go)", company: "Lesní Router", location: "Praha", workType: "Remote",
    salary: "100 000 - 135 000 Kč / měsíc", posted: 2,
    text: "Golang services that find a path through a map with no roads. gRPC, PostgreSQL, Kubernetes on GCP and a lot of profiling. You will share on-call with four people, one week in five.",
  },
  {
    board: "STARTUPJOBS", title: "C# .NET developer", company: "Pátá Kapka", location: "Praha", workType: "Hybrid",
    salary: "80 000 - 110 000 Kč / měsíc", posted: 2,
    text: "Software that counts drops of water, one by one. C# and .NET 8, ASP.NET Core, Entity Framework and SQL Server, running in Azure. You will look after two services from the first idea to monitoring.",
  },
  {
    board: "JOBSTACK", earlierOn: ["JOOBLE"], title: ".NET developer", company: "Ořechový Backend", location: "Zlín", workType: "Hybrid",
    salary: "65 000 - 90 000 Kč / měsíc", posted: 13, stored: 11,
    text: "Business software for a factory that makes invisible chairs. C# and .NET 8, SQL, Azure and a small Blazor frontend. We pair on the hard parts.",
  },
  {
    board: "SKILLETO", title: "Junior Python developer", company: "Datový Rybník", location: "Olomouc", workType: "Onsite",
    salary: "40 000 - 52 000 Kč / měsíc", posted: 19, stored: 15,
    text: "Write small scripts, turn them into services and learn how a database works along the way. Python, SQL, Linux and Git. A colleague will read everything you write and tell you why.",
  },
  {
    board: "JOBSCZ", title: "Medior backend vývojář/ka", company: "Tramvaj 99", location: "Praha", workType: "Hybrid",
    salary: "80 000 - 100 000 Kč / měsíc", posted: 24, stored: 18, isGone: true,
    text: "Jízdní řády pro město, které si kreslíme sami. Backend v Kotlinu a Springu, PostgreSQL, fronty zpráv a REST API pro mobilní aplikaci.",
  },

  // Data
  {
    board: "JOBSCZ", earlierOn: ["JOBSTACK"], title: "Data engineer", company: "Datový Rybník", location: "Praha", workType: "Hybrid",
    salary: "90 000 - 115 000 Kč / měsíc", posted: 3, stored: 3,
    text: "Build ETL pipelines in Python and SQL, run them in Airflow and load the results to Snowflake. You will work with analysts on data modelling and keep an eye on data quality.",
  },
  {
    board: "STARTUPJOBS", title: "Senior data engineer", company: "Jezevec Logistics", location: "Brno", workType: "Hybrid",
    salary: "110 000 - 140 000 Kč / měsíc", posted: 8,
    text: "Streams of positions from vans that never leave the garage. Apache Spark, Kafka and Python, a warehouse in BigQuery and Terraform for the infrastructure around it.",
  },
  {
    board: "COCUMA", title: "Data analyst", company: "Kapradí Health", location: "Praha", workType: "Hybrid",
    salary: "60 000 - 80 000 Kč / měsíc", posted: 5,
    text: "Answer questions with SQL, Python and Power BI, build analytics dashboards and explain what the numbers do not say. You will present your work to people who are not analysts.",
  },
  {
    board: "NOFLUFFJOBS", title: "Machine learning engineer", company: "Bílá Sova Research", location: "Remote", workType: "Remote",
    salary: "4 200 - 5 500 EUR / month", posted: 6, stored: 4,
    text: "Models that recognise birds nobody has seen. Python, PyTorch, MLOps on AWS and data pipelines in Airflow. You will take a model from a notebook to a service with monitoring.",
  },
  {
    board: "JOOBLE", title: "Datový analytik / analytička", company: "Severní Vydra", location: "Hradec Králové", workType: "Onsite",
    salary: "48 000 - 62 000 Kč / měsíc", posted: 21, stored: 14,
    text: "Připravíte přehledy v Power BI, napíšete dotazy v SQL a pomůžete kolegům s čísly. Hodí se základy Pythonu a chuť ptát se, proč data nesedí.",
  },
  {
    board: "WEB", title: "Data scientist", company: "Sedmikráska Systems", location: "Brno", workType: "Hybrid",
    posted: 28, stored: 22, isGone: true,
    text: "Forecast how flowers will sell in shops we made up. Python, Pandas, scikit-learn and SQL, with machine learning only where it helps.",
  },

  // DevOps
  {
    board: "JOBSCZ", earlierOn: ["STARTUPJOBS"], title: "DevOps engineer", company: "Paprikový Server", location: "Praha", workType: "Hybrid",
    salary: "95 000 - 125 000 Kč / měsíc", posted: 4, stored: 4,
    text: "Kubernetes, Docker and Terraform on AWS, CI/CD in GitLab, monitoring with Prometheus and Grafana. You will help product teams release on their own and sleep well afterwards.",
  },
  {
    board: "ATS", title: "Platform engineer", company: "Jezevec Logistics", location: "Brno", workType: "Remote",
    salary: "105 000 - 135 000 Kč / měsíc", posted: 9,
    text: "Look after the platform thirty developers build on. Kubernetes on GCP, Terraform, Go for the tooling and clear documentation for everybody else.",
  },
  {
    board: "JOBSTACK", title: "Linux administrátor/ka", company: "Plechová Kavka", location: "Ústí nad Labem", workType: "Onsite",
    salary: "50 000 - 70 000 Kč / měsíc", posted: 17, stored: 13,
    text: "Správa serverů s Linuxem, automatizace v Ansible, zálohy a dohled. Postupně přesouváme služby do Dockeru a uvítáme pomoc.",
  },
  {
    board: "NOFLUFFJOBS", title: "Cloud engineer", company: "Zubr v Cloudu", location: "Remote", workType: "Remote",
    salary: "3 900 - 5 000 EUR / month", posted: 12, stored: 9,
    text: "Azure and AWS for customers of a herd of bison. Terraform, CI/CD pipelines, networking and cost control. You will write down what you build so that others can run it.",
  },

  // QA
  {
    board: "JOBSCZ", earlierOn: ["COCUMA"], title: "QA automation engineer", company: "Borůvka Pay", location: "Praha", workType: "Hybrid",
    salary: "70 000 - 90 000 Kč / měsíc", posted: 2,
    text: "Own the test strategy for a payment app. Playwright and TypeScript for E2E testing, API tests, CI/CD test pipelines in GitLab and bug tracking in Jira. You decide what is worth automating.",
  },
  {
    board: "STARTUPJOBS", title: "Test engineer", company: "Hvězdný Šnek", location: "Ostrava", workType: "Hybrid",
    salary: "55 000 - 72 000 Kč / měsíc", posted: 41, stored: 40,
    text: "Test slow games quickly. Selenium for the web shop, manual testing for the games and performance testing before each release. Unity experience is a nice extra.",
  },
  {
    board: "JOBSCZ", title: "Tester/ka automatizace", company: "Pátá Kapka", location: "Ostrava", workType: "Onsite",
    salary: "48 000 - 65 000 Kč / měsíc", posted: 15, stored: 12,
    text: "Budete psát automatické testy v Cypressu a JavaScriptu, zakládat chyby v Jira a domlouvat se s vývojáři. Zkušenost se SQL je výhoda.",
  },
  {
    board: "SKILLETO", title: "Junior QA tester", company: "Rychlá Želva", location: "Praha", workType: "Onsite",
    salary: "38 000 - 48 000 Kč / měsíc", posted: 6,
    text: "Go through the app like a curious user, write down what breaks and learn to automate it with Playwright. No experience needed, patience is.",
  },

  // Mobile
  {
    board: "COCUMA", earlierOn: ["JOBSTACK"], title: "React Native developer", company: "Papírový Drak Studio", location: "Praha", workType: "Hybrid",
    salary: "80 000 - 105 000 Kč / měsíc", posted: 5, stored: 5,
    text: "A drawing app for phones and tablets. React Native, TypeScript, native modules in Kotlin and Swift, releases to App Store and Google Play every two weeks.",
  },
  {
    board: "JOBSCZ", title: "Android developer", company: "Hrnečku Vař Apps", location: "Brno", workType: "Hybrid",
    salary: "75 000 - 98 000 Kč / měsíc", posted: 9, stored: 7,
    text: "Kotlin, Jetpack Compose and MVVM in an app that reads recipes aloud. You will own offline mode and the timers.",
  },
  {
    board: "STARTUPJOBS", title: "iOS developer", company: "Kvantový Knedlík", location: "Praha", workType: "Remote",
    salary: "85 000 - 110 000 Kč / měsíc", posted: 11,
    text: "Swift and SwiftUI, Core Data, widgets and a watch app nobody asked for but everybody uses. REST API integration and releases through App Store.",
  },
];

const BOARD_HOST: Record<Exclude<Board, "WEB" | "ATS">, string> = {
  JOBSCZ: "jobs-cz.example.com",
  STARTUPJOBS: "startupjobs.example.com",
  COCUMA: "cocuma.example.com",
  JOBSTACK: "jobstack.example.com",
  NOFLUFFJOBS: "nofluffjobs.example.com",
  SKILLETO: "skilleto.example.com",
  JOOBLE: "jooble.example.com",
};

const slug = (text: string) =>
  text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const hostFor = (board: Board, company: string) =>
  board === "WEB" || board === "ATS" ? `${slug(company)}.example.com` : BOARD_HOST[board];

const HOURS_BEHIND_NOW = 3;
const daysAgo = (days: number) => new Date(Date.now() - days * MS_PER_DAY - HOURS_BEHIND_NOW * MS_PER_HOUR);

/**
 * Upstream gives every board's copy of a job its own card while the copy is less than 30 days old. An older copy has no
 * card any more, but it still counts: the newer one says "also on", and applying twice is refused.
 */
const EARLIER_COPY = { posted: 36, stored: 35, isGone: true } as const;

function toPosting({ earlierOn: _, text, posted, stored, ...shared }: Draft): Posting {
  return {
    ...shared,
    description: text,
    url: `https://${hostFor(shared.board, shared.company)}/${slug(shared.title)}-${slug(shared.company)}`,
    postedAt: daysAgo(posted),
    storedAt: stored === undefined ? null : daysAgo(stored),
  };
}

const withEarlierCopies = (draft: Draft): Draft[] => [
  draft,
  ...(draft.earlierOn ?? []).map((board) => ({ ...draft, ...EARLIER_COPY, board })),
];

export const POSTINGS: Posting[] = DRAFTS.flatMap(withEarlierCopies).map(toPosting);
