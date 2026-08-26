export type SkillGroupId = "frontend" | "backend" | "ai" | "tooling";

export interface SkillGroup {
	id: SkillGroupId;
	skills: string[];
}

export const skillGroups: SkillGroup[] = [
	{
		id: "frontend",
		skills: [
			"React",
			"TypeScript",
			"JavaScript",
			"Next.js",
			"Vue.js",
			"Redux Toolkit",
			"TanStack Query",
			"Tailwind CSS",
			"SASS",
			"Material UI",
			"shadcn/ui",
			"Bootstrap",
		],
	},
	{
		id: "backend",
		skills: [
			"C#",
			".NET",
			"Entity Framework",
			"Node.js",
			"Express.js",
			"PostgreSQL",
			"SQL Server",
			"Prisma",
			"Supabase",
			"Neon",
			"GraphQL",
			"REST APIs",
			"MySQL",
			"Laravel",
		],
	},
	{
		id: "ai",
		skills: [
			"Claude Code",
			"Anthropic API",
			"OpenAI API",
			"MCP",
			"RAG",
			"Prompt Engineering",
			"Ollama",
			"GitHub Copilot",
			"AI-assisted Review",
		],
	},
	{
		id: "tooling",
		skills: [
			"Vite",
			"Webpack",
			"Nx",
			"Git",
			"GitHub Actions",
			"Vitest",
			"Jest",
			"Playwright",
			"Docker",
			"Jira",
			"Code Review",
		],
	},
];

export const portfolioTechAndSkills = [
	"React",
	"TypeScript",
	"Tailwind CSS",
	"Vite",
	"HTML",
	"CSS",
	"GitHub Pages",
	"npm",
];
