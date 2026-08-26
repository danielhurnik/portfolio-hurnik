export const translations = {
  en: {
    columns: {
      about: "About",
      experience: "Experience",
      skills: "Skills",
      projects: "Projects",
      contact: "Contact",
    },
    home: {
      role: "Full-Stack Developer",
      bio: "Full-stack developer from Ostrava, four years into building SaaS platforms and web apps. React and TypeScript on the front, .NET and Node.js behind it — with AI built into how I work, not bolted on at the end. I've shipped on large greenfield teams and run freelance projects end to end.",
      labels: {
        role: "Role",
        focus: "Focus",
        stack: "Stack",
        experience: "Experience",
        languages: "Languages",
        location: "Location",
      },
      values: {
        role: "AI-Powered Full-Stack Developer",
        focus: "React, TypeScript, .NET, AI",
        stack: "React, TS, C#/.NET, Node.js, SQL",
        experience: "4+ years",
        languages: "Czech, English, Russian",
        location: "Ostrava, CZ · Hybrid / Remote",
      },
      resumeUrl: "/portfolio-hurnik/resume-en.pdf",
      resumeLabel: "Résumé",
    },
    experience: {
      sectionLabel: "Work Experience",
      partTime: "Earlier",
      detailHint: "Select a role for details",
      current: "Current",
      dialogStack: "Tech stack",
      dialogHighlights: "Highlights",
      positions: [
        {
          title: "AI-Powered Full-Stack Developer",
          company: "ITIXO",
          meta: "Ostrava · Hybrid · Contract",
          period: "May 2026 – Present",
          current: true,
          skills: ["C#", ".NET", "Entity Framework", "React", "TypeScript", "SQL", "REST APIs", "AI Integration"],
          advancements: ["Full-stack ownership", "AI-assisted delivery", "Cross-team collaboration"],
          description: `- Full-stack development on client products — C# and .NET back ends with Entity Framework, React and TypeScript on the front
- AI-assisted delivery: coding agents and LLM tooling as a standard part of the day-to-day workflow, from scaffolding to review
- Working across the whole path to production: frontend, backend, data model and deployment
- Hybrid role based in Ostrava, collaborating closely with the team on scope and technical direction`,
        },
        {
          title: "Freelance Full-Stack Developer",
          company: "Self-employed",
          meta: "Remote · Project-based",
          period: "Aug 2025 – Present",
          current: true,
          skills: ["React", "Next.js", "TypeScript", "Node.js", "Supabase", "Tailwind CSS", "SaaS", "E-commerce"],
          advancements: ["End-to-end project ownership", "Client communication", "Scoping and estimation"],
          description: `- Project-based work for companies alongside my main role, across both frontend and backend
- Projects ranging from data-heavy SaaS platforms and e-commerce systems down to smaller SPAs
- Full ownership of a delivery: scoping, build, deployment and handover
- Active use of AI in the workflow to automate routine work and shorten the path from idea to shipped feature`,
        },
        {
          title: "Frontend Developer",
          company: "First Information Systems, s.r.o.",
          meta: "Ostrava · On-site · Full-time",
          period: "Feb 2023 – Aug 2025",
          skills: ["React", "TypeScript", "Tailwind CSS", "Redux", "Jest", "Webpack", "Vite", "TanStack Query"],
          advancements: ["Migrated Webpack to Vite", "Introduced structured bug reporting", "Mentored junior QA testers"],
          description: `- Part of a cross-functional team (5 FE, 5 BE) building 3 SaaS products under RSV — a unified platform automating construction industry workflows
- Delivered a greenfield budgeting application used by major clients including ČEZ and SKANSKA
- Migrated the build system from Webpack to Vite, cutting build times significantly
- Built a GitHub Action posting pull request notifications into Microsoft Teams
- Authored bug reporting templates and testing guidelines that standardised QA communication
- Mentored junior QA testers on defect prioritisation and classification`,
        },
        {
          title: "Frontend Developer",
          company: "Webdevel s.r.o.",
          meta: "Ostrava · On-site · Full-time",
          period: "Nov 2021 – Jan 2023",
          skills: ["Vue.js", "Laravel", "PHP", "MySQL", "WordPress", "Bootstrap", "Sass", "Git"],
          advancements: ["Project management", "Hiring process", "Client-facing work", "Mentoring juniors"],
          description: `- Built application front ends in Vue.js from wireframes and designs, with partial backend work in Laravel
- Maintained live websites including hosting, DNS, WordPress and e-commerce platforms
- Took part in hiring by assessing candidates for technical and team fit
- Worked directly with clients to gather requirements and align solutions with expectations`,
        },
      ],
      partTimeJobs: [
        { role: "Bartender", company: "Ypsilon s.r.o.", period: "2020 – 2021" },
        { role: "Replenishment Analyst", company: "D-SPORT s.r.o.", period: "2018 – 2019" },
      ],
    },
    skills: {
      bio: "Four years of SaaS and web development, now working across the full stack with AI as part of the toolchain. I care about clean code, sensible architecture and shipping things that actually work.",
      groups: {
        frontend: "Frontend",
        backend: "Backend & Data",
        ai: "AI & Automation",
        tooling: "Tooling & Workflow",
      },
    },
    projects: {
      wip: "WIP",
      live: "Live",
      items: [
        {
          title: "2LLazy",
          description: "Job-search and application tracker for developers. Scrapes public job boards and employer ATS feeds, ranks postings with a BM25 lexical ranker against a hand-built skill taxonomy, and tracks every application through to interview. Fully deterministic — no API keys, no paid services.",
        },
        {
          title: "Pulse — Risk Dashboard",
          description: "Real-time transaction risk dashboard for fraud analysts. AI risk scoring over GPT-4o, CSV/XLSX ingest with AI column mapping, bulk analysis with concurrency control, and a live review queue. Full CZ/PL locale and currency support.",
        },
        {
          title: "Pizza CMS",
          description: "Pizza ordering platform built as a TypeScript monorepo. Express and Apollo GraphQL API backed by Prisma and PostgreSQL with JWT auth, scheduled jobs and Excel exports; React and Ant Design on the front.",
        },
        {
          title: "Portfolio",
          description: "This site — a horizontal bento layout with three themes, a mouse spotlight, full CZ/EN localisation and column-based navigation.",
        },
      ],
    },
    contact: {
      intro: "Have a project in mind, or just want to say hello? Feel free to reach out.",
      emailLabel: "Email",
      phoneLabel: "Phone",
      locationLabel: "Location",
      locationValue: "Ostrava, CZ",
      namePlaceholder: "Your name",
      emailPlaceholder: "your@email.com",
      messagePlaceholder: "Your message",
      submit: "Send message",
      sending: "Sending…",
      success: "Message sent — I'll get back to you soon.",
      error: "Something went wrong. Try email instead?",
    },
    nav: {
      switchLanguage: "Switch to Czech",
      scrollLeft: "Previous section",
      scrollRight: "Next section",
    },
    loading: {
      greeting: "Daniel Hurník",
      subtitle: "Full-Stack Developer · Ostrava",
      skip: "Skip",
    },
  },
  cs: {
    columns: {
      about: "O mně",
      experience: "Zkušenosti",
      skills: "Dovednosti",
      projects: "Projekty",
      contact: "Kontakt",
    },
    home: {
      role: "Full-Stack Developer",
      bio: "Full-stack vývojář z Ostravy, čtvrtým rokem stavím SaaS platformy a webové aplikace. React a TypeScript na frontendu, .NET a Node.js za ním — a AI zapojenou přímo do vývoje, ne přilepenou na konci. Prošel jsem si velké greenfield týmy i freelance projekty vedené od začátku do konce.",
      labels: {
        role: "Pozice",
        focus: "Zaměření",
        stack: "Technologie",
        experience: "Praxe",
        languages: "Jazyky",
        location: "Lokalita",
      },
      values: {
        role: "AI-Powered Full-Stack Developer",
        focus: "React, TypeScript, .NET, AI",
        stack: "React, TS, C#/.NET, Node.js, SQL",
        experience: "4+ roky",
        languages: "Čeština, Angličtina, Ruština",
        location: "Ostrava, CZ · Hybridně / Na dálku",
      },
      resumeUrl: "/portfolio-hurnik/resume-cs.pdf",
      resumeLabel: "Životopis",
    },
    experience: {
      sectionLabel: "Pracovní zkušenosti",
      partTime: "Dřívější praxe",
      detailHint: "Klikněte na pozici pro detail",
      current: "Současná",
      dialogStack: "Technologie",
      dialogHighlights: "Přínosy",
      positions: [
        {
          title: "AI-Powered Full-Stack Developer",
          company: "ITIXO",
          meta: "Ostrava · Hybridně · Na smlouvu",
          period: "Květen 2026 – Současnost",
          current: true,
          skills: ["C#", ".NET", "Entity Framework", "React", "TypeScript", "SQL", "REST APIs", "AI Integrace"],
          advancements: ["Full-stack odpovědnost", "AI-asistovaný vývoj", "Spolupráce napříč týmy"],
          description: `- Full-stack vývoj klientských produktů — backend v C# a .NET s Entity Framework, frontend v Reactu a TypeScriptu
- AI-asistovaný vývoj: kódovací agenti a LLM nástroje jako běžná součást denního workflow, od scaffoldingu po review
- Práce napříč celou cestou do produkce: frontend, backend, datový model i nasazení
- Hybridní pozice v Ostravě, úzká spolupráce s týmem na rozsahu a technickém směřování`,
        },
        {
          title: "Freelance Full-Stack Developer",
          company: "Samostatná výdělečná činnost",
          meta: "Na dálku · Projektově",
          period: "Srpen 2025 – Současnost",
          current: true,
          skills: ["React", "Next.js", "TypeScript", "Node.js", "Supabase", "Tailwind CSS", "SaaS", "E-commerce"],
          advancements: ["Kompletní vedení projektů", "Komunikace s klienty", "Scoping a odhady"],
          description: `- Projektová spolupráce s firmami vedle hlavního úvazku, na frontendu i backendu
- Projekty od datově náročných SaaS platforem a e-commerce systémů až po menší SPA
- Kompletní odpovědnost za dodávku: scoping, vývoj, nasazení a předání
- Aktivní zapojení AI do workflow pro automatizaci rutiny a zkrácení cesty od nápadu k hotové funkci`,
        },
        {
          title: "Frontend Developer",
          company: "First Information Systems, s.r.o.",
          meta: "Ostrava · Na místě · Plný úvazek",
          period: "Únor 2023 – Srpen 2025",
          skills: ["React", "TypeScript", "Tailwind CSS", "Redux", "Jest", "Webpack", "Vite", "TanStack Query"],
          advancements: ["Migrace z Webpacku na Vite", "Zavedení strukturovaného hlášení chyb", "Mentoring junior QA testerů"],
          description: `- Člen cross-funkčního týmu (5 FE, 5 BE) vyvíjejícího 3 SaaS produkty v platformě RSV pro automatizaci procesů ve stavebnictví
- Vývoj greenfield rozpočtové aplikace pro významné klienty včetně ČEZ a SKANSKA
- Migrace build systému z Webpacku na Vite — výrazné zrychlení buildů
- Vytvoření GitHub Action pro odesílání notifikací o pull requestech do Microsoft Teams
- Zavedení šablon pro hlášení chyb a testovacích postupů, které sjednotily komunikaci s QA
- Mentoring junior QA testerů v prioritizaci a klasifikaci defektů`,
        },
        {
          title: "Frontend Developer",
          company: "Webdevel s.r.o.",
          meta: "Ostrava · Na místě · Plný úvazek",
          period: "Listopad 2021 – Leden 2023",
          skills: ["Vue.js", "Laravel", "PHP", "MySQL", "WordPress", "Bootstrap", "Sass", "Git"],
          advancements: ["Správa projektů", "Nábor zaměstnanců", "Komunikace s klienty", "Mentoring juniorů"],
          description: `- Tvorba frontendu webových aplikací ve Vue.js podle grafických návrhů, s částečným přesahem do backendu v Laravelu
- Správa běžících webů včetně hostingu, DNS, WordPressu a e-commerce platforem
- Účast na náboru zaměstnanců — posouzení technické způsobilosti a zapadnutí do týmu
- Přímá komunikace s klienty, zjišťování požadavků a návrh odpovídajících řešení`,
        },
      ],
      partTimeJobs: [
        { role: "Barman", company: "Ypsilon s.r.o.", period: "2020 – 2021" },
        { role: "Analytik zásob", company: "D-SPORT s.r.o.", period: "2018 – 2019" },
      ],
    },
    skills: {
      bio: "Čtyři roky praxe v SaaS a webovém vývoji, dnes napříč celým stackem a s AI jako součástí nástrojů. Záleží mi na čistém kódu, rozumné architektuře a na tom, aby výsledek fungoval.",
      groups: {
        frontend: "Frontend",
        backend: "Backend a data",
        ai: "AI a automatizace",
        tooling: "Nástroje a workflow",
      },
    },
    projects: {
      wip: "Vývoj",
      live: "Živě",
      items: [
        {
          title: "2LLazy",
          description: "Nástroj pro hledání práce a správu přihlášek pro vývojáře. Sbírá nabídky z veřejných job boardů a ATS firem, řadí je BM25 rankerem podle vlastní taxonomie dovedností a sleduje každou přihlášku až k pohovoru. Plně deterministický — bez API klíčů a placených služeb.",
        },
        {
          title: "Pulse — Risk Dashboard",
          description: "Dashboard pro správu rizik transakcí v reálném čase. AI hodnocení rizika přes GPT-4o, import CSV/XLSX s AI mapováním sloupců, hromadná analýza s řízenou souběžností a živá fronta ke schválení. Plná podpora CZ/PL lokalizace a měn.",
        },
        {
          title: "Pizza CMS",
          description: "Platforma pro objednávání pizzy postavená jako TypeScript monorepo. Express a Apollo GraphQL API nad Prismou a PostgreSQL s JWT autentizací, plánovanými úlohami a exporty do Excelu; frontend v Reactu a Ant Designu.",
        },
        {
          title: "Portfolio",
          description: "Tento web — horizontální bento layout se třemi tématy, světelným efektem myši, plnou CZ/EN lokalizací a navigací po sloupcích.",
        },
      ],
    },
    contact: {
      intro: "Máte projekt nebo mě chcete jen pozdravit? Klidně se ozvěte.",
      emailLabel: "E-mail",
      phoneLabel: "Telefon",
      locationLabel: "Lokalita",
      locationValue: "Ostrava, CZ",
      namePlaceholder: "Vaše jméno",
      emailPlaceholder: "vas@email.cz",
      messagePlaceholder: "Vaše zpráva",
      submit: "Odeslat zprávu",
      sending: "Odesílám…",
      success: "Zpráva odeslána — brzy se ozvu.",
      error: "Něco se pokazilo. Zkusíte raději e-mail?",
    },
    nav: {
      switchLanguage: "Přepnout do angličtiny",
      scrollLeft: "Předchozí sekce",
      scrollRight: "Další sekce",
    },
    loading: {
      greeting: "Daniel Hurník",
      subtitle: "Full-Stack Developer · Ostrava",
      skip: "Přeskočit",
    },
  },
} as const;

export type Translations = typeof translations;
