import { repo } from "./Profile";

export interface ProjectMeta {
	skills: string[];
	/** Left out while the repository is private. */
	github?: string;
	live?: string;
	status?: "wip" | "prototype";
	easterEgg?: boolean;
	demo?: ProjectDemo;
}

export interface ProjectDemo {
	url: string;
	preview: string;
	/** Set for phone apps, which are shown in a phone: the colour of the app behind the status bar. */
	paper?: string;
}

/** Finished pages in `public/demos`. Their sources and build steps are in `demos`. */
const hosted = (slug: string, paper?: string): ProjectDemo => ({
	url: `/demos/${slug}/index.html`,
	preview: `/demos/${slug}/preview.webp`,
	paper,
});

/** Same order as `projects.items` in the translations, and as the wagons. */
export const PROJECTS: ProjectMeta[] = [
	{
		skills: ["Python", "LangGraph", "Neo4j", "Ollama", "FastAPI", "React", "TypeScript", "Nx"],
		github: repo("blast-radius"),
		demo: { ...hosted("blast-radius"), url: "https://danielhurnik.github.io/blast-radius/" },
		status: "wip",
	},
	{
		skills: ["React Native", "Expo", "TypeScript", "Supabase", "PostGIS", "TanStack Query"],
		demo: hosted("thirdspace", "#fffbf5"),
		status: "wip",
	},
	{
		skills: ["Go", "SQLite", "React Native", "Expo", "TypeScript"],
		github: repo("Hairpin"),
		demo: hosted("hairpin", "#0b0c0f"),
		status: "wip",
	},
	{
		skills: ["TypeScript", "Node.js", "MCP", "SQLite"],
		github: repo("paid-mcp-gate"),
		demo: hosted("paid-mcp-gate"),
		status: "prototype",
	},
	{
		skills: ["Next.js 16", "React 19", "TypeScript", "Prisma", "PostgreSQL", "GraphQL", "Playwright", "MUI"],
		github: repo("2LLazy"),
		demo: hosted("2llazy"),
		status: "wip",
	},
	{
		skills: ["React", "TypeScript", "Three.js", "Tailwind CSS", "Vite"],
		github: repo("portfolio-hurnik"),
		easterEgg: true,
	},
];
