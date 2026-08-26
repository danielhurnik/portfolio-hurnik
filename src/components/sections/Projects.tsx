import { useState } from "react";
import { Github, ExternalLink } from "lucide-react";
import Column from "../helper-components/Column";
import SkillsAcquired from "../helper-components/SkilllsAcquired";
import { useLanguage } from "../../context/LanguageContext";
import { translations } from "../../i18n/translations";
import { repo } from "../../consts/Profile";

interface ProjectMeta {
	skills: string[];
	github: string;
	live?: string;
	wip?: boolean;
	easterEgg?: boolean;
}

const PROJECTS: ProjectMeta[] = [
	{
		skills: ["Next.js 16", "React 19", "TypeScript", "Prisma", "PostgreSQL", "GraphQL", "Playwright", "MUI"],
		github: repo("2LLazy"),
		wip: true,
	},
	{
		skills: ["React", "TypeScript", "Redux Toolkit", "Tailwind", "shadcn/ui", "Supabase", "OpenAI", "Vitest"],
		github: repo("Pulse-Risk-Dashboard"),
		live: "https://pulseriskdashboard.netlify.app/",
	},
	{
		skills: ["TypeScript", "Node.js", "Express", "Apollo GraphQL", "Prisma", "PostgreSQL", "React", "Monorepo"],
		github: repo("pizza_cms"),
	},
	{
		skills: ["React", "TypeScript", "Tailwind CSS", "Vite"],
		github: repo("portfolio-hurnik"),
		easterEgg: true,
	},
];

const Projects: React.FunctionComponent<{ index: number }> = ({ index }) => {
	const { language } = useLanguage();
	const t = translations[language];
	const [easterEggVisible, setEasterEggVisible] = useState<string | null>(null);

	const projects = PROJECTS.map((p, i) => ({ ...p, ...t.projects.items[i] }));

	return (
		<Column title={t.columns.projects} index={index}>
			<div className="space-y-3">
				{projects.map((project) => (
					<article key={project.title} className="project-card p-4">
						<div className="flex items-start justify-between gap-3 mb-2">
							<div className="flex items-center gap-2 flex-wrap min-w-0">
								<h3 className="text-sm font-medium" style={{ color: "var(--color-text)" }}>
									{project.title}
								</h3>
								{project.wip && (
									<span
										className="text-[9px] uppercase tracking-[0.12em] px-1.5 py-0.5 rounded"
										style={{
											color: "var(--color-dim)",
											border: "1px solid var(--color-border)",
										}}
									>
										{t.projects.wip}
									</span>
								)}
								{project.live && (
									<span className="badge-current">{t.projects.live}</span>
								)}
							</div>
							<div className="flex items-center gap-0.5 shrink-0 -mr-1.5 -mt-1.5">
								<a
									href={project.github}
									target="_blank"
									rel="noopener noreferrer"
									aria-label={`${project.title} on GitHub`}
									title="GitHub"
									className="icon-link"
								>
									<Github size={14} />
								</a>
								{project.live && (
									<a
										href={project.live}
										target="_blank"
										rel="noopener noreferrer"
										aria-label={`${project.title} live demo`}
										title="Live demo"
										className="icon-link"
									>
										<ExternalLink size={14} />
									</a>
								)}
								{project.easterEgg && (
									<div
										className="relative"
										onMouseEnter={() => setEasterEggVisible(project.title)}
										onMouseLeave={() => setEasterEggVisible(null)}
									>
										<span className="icon-link cursor-default" aria-hidden="true">
											<ExternalLink size={14} />
										</span>
										{easterEggVisible === project.title && (
											<div
												className="absolute right-0 bottom-full mb-2 px-2 py-1 rounded text-[10px] whitespace-nowrap pointer-events-none"
												style={{
													zIndex: 20,
													background: "var(--color-surface-raised)",
													color: "var(--color-text)",
													border: "1px solid var(--color-accent-border)",
												}}
											>
												you're already here dummy
											</div>
										)}
									</div>
								)}
							</div>
						</div>
						<p className="text-xs leading-relaxed mb-3" style={{ color: "var(--color-muted)" }}>
							{project.description}
						</p>
						<SkillsAcquired acquiredSkills={project.skills} />
					</article>
				))}
			</div>
		</Column>
	);
};

export default Projects;
