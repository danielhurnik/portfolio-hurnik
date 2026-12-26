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
		{ label: "danielhurnik.github.io", href: "https://danielhurnik.github.io" },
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
		"Full-stack developer with five years building SaaS platforms and web applications. React and TypeScript on the front, .NET and Node.js behind it, with AI tooling built into the day-to-day workflow. Experienced both on large greenfield teams and running freelance projects end to end.",
	experience: [
		{
			role: "AI-Powered Full-Stack Developer",
			company: "ITIXO",
			period: "May 2026 – Present",
			meta: "Ostrava · Hybrid · Contract",
			bullets: [
				"Main product: Screentix (screentix.cz), a platform that runs screens in conferences, shops, restaurants and offices from one dashboard and updates them within seconds.",
				"Screentix ran 40+ screens at Update Conference in Prague, a three-day event with more than 1,000 people.",
				"Startup-style team: work across the C#/.NET back end with Entity Framework, React and TypeScript front end, data model and deployment, with coding agents used daily.",
			],
		},
		{
			role: "Freelance Full-Stack Developer",
			company: "Self-employed",
			period: "Aug 2025 – Present",
			meta: "Remote · Project-based",
			bullets: [
				"Daddy's Garage (in progress): a complete redesign for a seller of premium and sports cars, with a blog and an admin for the client. React, Express, Prisma, PostgreSQL.",
				"SVX: contract work on the company's administration system, solving issues in their existing code.",
				"Full delivery ownership: scoping, build, deployment and handover.",
			],
		},
		{
			role: "Frontend Developer",
			company: "First Information Systems, s.r.o.",
			period: "Feb 2023 – Aug 2025",
			meta: "Ostrava · Full-time",
			bullets: [
				"RSV.online: a platform that takes construction projects from the first bid to the warranty, used by five of the top 10 construction companies. Team of 5 FE and 5 BE, three products.",
				"Delivered a new budgeting application, built from scratch and used by major clients including ČEZ and SKANSKA.",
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
				"Maintained live websites, including hosting, DNS, WordPress and e-commerce platforms.",
				"Took part in hiring, and worked directly with clients to gather requirements.",
			],
		},
	],
	skills: [
		["Frontend", "React, TypeScript, JavaScript, Next.js, Vue.js, Redux Toolkit, TanStack Query, Tailwind CSS, SASS, Material UI"],
		["Backend & Data", "C#, .NET, Entity Framework, Node.js, Express.js, PostgreSQL, SQL Server, Prisma, Supabase, Neon, GraphQL, REST APIs"],
		["AI & Automation", "Claude Code, Anthropic & OpenAI APIs, MCP, RAG, multi-agent orchestration, Ollama, GitHub Copilot"],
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
		"Full-stack vývojář s pětiletou praxí ve vývoji SaaS platforem a webových aplikací. React a TypeScript na frontendu, .NET a Node.js za ním, s AI nástroji zapojenými přímo do denního workflow. Zkušenosti z velkých greenfield týmů i z freelance projektů vedených od začátku do konce.",
	experience: [
		{
			role: "AI-Powered Full-Stack Developer",
			company: "ITIXO",
			period: "Květen 2026 – Současnost",
			meta: "Ostrava · Hybridně · Na smlouvu",
			bullets: [
				"Hlavní produkt: Screentix (screentix.cz), platforma, která z jednoho místa řídí obrazovky na konferencích, v obchodech, restauracích a kancelářích a mění je během pár sekund.",
				"Screentix řídil přes 40 obrazovek na třídenní Update Conference v Praze, kam přišlo více než 1000 lidí.",
				"Tým funguje jako startup: práce na backendu v C#/.NET s Entity Framework, frontendu v Reactu a TypeScriptu, datovém modelu i nasazení, s kódovacími agenty v denním použití.",
			],
		},
		{
			role: "Freelance Full-Stack Developer",
			company: "Samostatná výdělečná činnost",
			period: "Srpen 2025 – Současnost",
			meta: "Na dálku · Projektově",
			bullets: [
				"Daddy's Garage (ve vývoji): kompletní redesign webu pro prodejce prémiových a sportovních aut, s blogem a administrací pro klienta. React, Express, Prisma, PostgreSQL.",
				"SVX: kontraktní práce na administračním systému firmy, řešení konkrétních úkolů v jejich stávajícím kódu.",
				"Kompletní odpovědnost za dodávku: scoping, vývoj, nasazení a předání.",
			],
		},
		{
			role: "Frontend Developer",
			company: "First Information Systems, s.r.o.",
			period: "Únor 2023 – Srpen 2025",
			meta: "Ostrava · Plný úvazek",
			bullets: [
				"RSV.online: platforma pro řízení staveb od nabídky až po záruku, ve které řídí projekty pět z TOP 10 stavebních firem. Tým 5 FE a 5 BE, tři produkty.",
				"Vývoj nové rozpočtové aplikace od nuly, kterou používají významní klienti včetně ČEZ a SKANSKA.",
				"Migrace build systému z Webpacku na Vite a výrazné zrychlení buildů.",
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
				"Správa běžících webů včetně hostingu, DNS, WordPressu a e-commerce platforem.",
				"Účast na náboru zaměstnanců a přímá komunikace s klienty při sběru požadavků.",
			],
		},
	],
	skills: [
		["Frontend", "React, TypeScript, JavaScript, Next.js, Vue.js, Redux Toolkit, TanStack Query, Tailwind CSS, SASS, Material UI"],
		["Backend a data", "C#, .NET, Entity Framework, Node.js, Express.js, PostgreSQL, SQL Server, Prisma, Supabase, Neon, GraphQL, REST API"],
		["AI a automatizace", "Claude Code, Anthropic & OpenAI API, MCP, RAG, orchestrace více AI agentů, Ollama, GitHub Copilot"],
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
