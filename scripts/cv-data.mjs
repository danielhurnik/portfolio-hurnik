// Source of truth for the generated résumé PDFs (public/resume-en.pdf, public/resume-cs.pdf).
// Keep this in sync with src/i18n/translations.ts when experience changes.

export const shared = {
	name: "Daniel Hurník",
	location: "Ostrava, CZ",
	phone: "+420 608 400 842",
	email: "daniel.gurnik@gmail.com",
	links: [
		{ label: "github.com/danielhurnik", href: "https://github.com/danielhurnik" },
		{ label: "linkedin.com/in/daniel-hurník", href: "https://www.linkedin.com/in/daniel-hurník-077b27231/" },
		{ label: "danielhurnik.github.io/portfolio-hurnik", href: "https://danielhurnik.github.io/portfolio-hurnik" },
	],
};

export const en = {
	lang: "en",
	title: "Full-Stack Developer",
	sections: {
		profile: "Profile",
		experience: "Experience",
		skills: "Skills",
		languages: "Languages",
		education: "Education",
	},
	profile:
		"Full-stack developer with four years building SaaS platforms and web applications. React and TypeScript on the front, .NET and Node.js behind it, with AI tooling built into the day-to-day workflow. Experienced both on large greenfield teams and running freelance projects end to end.",
	experience: [
		{
			role: "AI-Powered Full-Stack Developer",
			company: "ITIXO",
			period: "May 2026 – Present",
			meta: "Ostrava · Hybrid · Contract",
			bullets: [
				"Full-stack delivery on client products — C# and .NET back ends with Entity Framework, React and TypeScript on the front.",
				"AI-assisted workflow: coding agents and LLM tooling used daily, from scaffolding through to review.",
				"Ownership across the whole path to production — frontend, backend, data model and deployment.",
			],
		},
		{
			role: "Freelance Full-Stack Developer",
			company: "Self-employed",
			period: "Aug 2025 – Present",
			meta: "Remote · Project-based",
			bullets: [
				"Project-based frontend and backend work for companies, alongside my main role.",
				"Data-heavy SaaS platforms, e-commerce systems and smaller single-page apps.",
				"Full delivery ownership: scoping, build, deployment and handover.",
			],
		},
		{
			role: "Frontend Developer",
			company: "First Information Systems, s.r.o.",
			period: "Feb 2023 – Aug 2025",
			meta: "Ostrava · Full-time",
			bullets: [
				"Cross-functional team (5 FE / 5 BE) building 3 SaaS products on RSV, a construction-workflow platform.",
				"Delivered a greenfield budgeting application used by major clients including ČEZ and SKANSKA.",
				"Migrated the build system from Webpack to Vite, cutting build times significantly.",
				"Built a GitHub Action posting pull request notifications into Microsoft Teams.",
				"Introduced bug-reporting templates and testing guidelines; mentored junior QA testers.",
			],
		},
		{
			role: "Frontend Developer",
			company: "Webdevel s.r.o.",
			period: "Nov 2021 – Jan 2023",
			meta: "Ostrava · Full-time",
			bullets: [
				"Built Vue.js application front ends from designs, with partial backend work in Laravel.",
				"Maintained live websites — hosting, DNS, WordPress and e-commerce platforms.",
				"Took part in hiring, and worked directly with clients to gather requirements.",
			],
		},
	],
	skills: [
		["Frontend", "React, TypeScript, JavaScript, Next.js, Vue.js, Redux Toolkit, TanStack Query, Tailwind CSS, SASS, Material UI"],
		["Backend & Data", "C#, .NET, Entity Framework, Node.js, Express.js, PostgreSQL, SQL Server, Prisma, Supabase, Neon, GraphQL, REST APIs"],
		["AI & Automation", "Claude Code, Anthropic & OpenAI APIs, MCP, RAG, prompt engineering, Ollama, GitHub Copilot"],
		["Tooling", "Vite, Webpack, Nx, Git, GitHub Actions, Vitest, Jest, Playwright, Docker, Jira"],
	],
	languages: [
		["Czech", "Native"],
		["English", "Professional (C1)"],
		["Russian", "Intermediate (B1)"],
	],
	education: {
		school: "Soukromé gymnázium a Střední odborná škola s.r.o.",
		period: "2017 – 2021",
	},
};

export const cs = {
	lang: "cs",
	title: "Full-Stack Developer",
	sections: {
		profile: "Profil",
		experience: "Pracovní zkušenosti",
		skills: "Dovednosti",
		languages: "Jazyky",
		education: "Vzdělání",
	},
	profile:
		"Full-stack vývojář se čtyřletou praxí ve vývoji SaaS platforem a webových aplikací. React a TypeScript na frontendu, .NET a Node.js za ním, s AI nástroji zapojenými přímo do denního workflow. Zkušenosti z velkých greenfield týmů i z freelance projektů vedených od začátku do konce.",
	experience: [
		{
			role: "AI-Powered Full-Stack Developer",
			company: "ITIXO",
			period: "Květen 2026 – Současnost",
			meta: "Ostrava · Hybridně · Na smlouvu",
			bullets: [
				"Full-stack vývoj klientských produktů — backend v C# a .NET s Entity Framework, frontend v Reactu a TypeScriptu.",
				"AI-asistovaný workflow: kódovací agenti a LLM nástroje v denním použití, od scaffoldingu po review.",
				"Odpovědnost napříč celou cestou do produkce — frontend, backend, datový model i nasazení.",
			],
		},
		{
			role: "Freelance Full-Stack Developer",
			company: "Samostatná výdělečná činnost",
			period: "Srpen 2025 – Současnost",
			meta: "Na dálku · Projektově",
			bullets: [
				"Projektová spolupráce s firmami na frontendu i backendu, vedle hlavního úvazku.",
				"Datově náročné SaaS platformy, e-commerce systémy a menší jednostránkové aplikace.",
				"Kompletní odpovědnost za dodávku: scoping, vývoj, nasazení a předání.",
			],
		},
		{
			role: "Frontend Developer",
			company: "First Information Systems, s.r.o.",
			period: "Únor 2023 – Srpen 2025",
			meta: "Ostrava · Plný úvazek",
			bullets: [
				"Cross-funkční tým (5 FE / 5 BE) vyvíjející 3 SaaS produkty na platformě RSV pro procesy ve stavebnictví.",
				"Vývoj greenfield rozpočtové aplikace pro významné klienty včetně ČEZ a SKANSKA.",
				"Migrace build systému z Webpacku na Vite — výrazné zrychlení buildů.",
				"Vytvoření GitHub Action pro notifikace o pull requestech do Microsoft Teams.",
				"Zavedení šablon pro hlášení chyb a testovacích postupů; mentoring junior QA testerů.",
			],
		},
		{
			role: "Frontend Developer",
			company: "Webdevel s.r.o.",
			period: "Listopad 2021 – Leden 2023",
			meta: "Ostrava · Plný úvazek",
			bullets: [
				"Tvorba frontendu webových aplikací ve Vue.js podle návrhů, s částečným přesahem do Laravelu.",
				"Správa běžících webů — hosting, DNS, WordPress a e-commerce platformy.",
				"Účast na náboru zaměstnanců a přímá komunikace s klienty při sběru požadavků.",
			],
		},
	],
	skills: [
		["Frontend", "React, TypeScript, JavaScript, Next.js, Vue.js, Redux Toolkit, TanStack Query, Tailwind CSS, SASS, Material UI"],
		["Backend a data", "C#, .NET, Entity Framework, Node.js, Express.js, PostgreSQL, SQL Server, Prisma, Supabase, Neon, GraphQL, REST API"],
		["AI a automatizace", "Claude Code, Anthropic & OpenAI API, MCP, RAG, prompt engineering, Ollama, GitHub Copilot"],
		["Nástroje", "Vite, Webpack, Nx, Git, GitHub Actions, Vitest, Jest, Playwright, Docker, Jira"],
	],
	languages: [
		["Čeština", "Rodilý mluvčí"],
		["Angličtina", "Profesionální (C1)"],
		["Ruština", "Středně pokročilá (B1)"],
	],
	education: {
		school: "Soukromé gymnázium a Střední odborná škola s.r.o.",
		period: "2017 – 2021",
	},
};
