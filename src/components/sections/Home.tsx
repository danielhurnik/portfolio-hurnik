import { Github, Linkedin, FileText, Mail } from "lucide-react";
import Column from "../helper-components/Column";
import { useLanguage } from "../../context/LanguageContext";
import { translations } from "../../i18n/translations";
import { CONTACT, SOCIAL } from "../../consts/Profile";

const Home: React.FunctionComponent<{ index: number }> = ({ index }) => {
	const { language } = useLanguage();
	const t = translations[language];

	const links = [
		{ href: SOCIAL.linkedin, icon: <Linkedin size={16} />, label: "LinkedIn" },
		{ href: SOCIAL.github, icon: <Github size={16} />, label: "GitHub" },
		{ href: `mailto:${CONTACT.email}`, icon: <Mail size={16} />, label: "Email" },
		{ href: t.home.resumeUrl, icon: <FileText size={16} />, label: t.home.resumeLabel },
	];

	return (
		<Column title={t.columns.about} index={index}>
			<div className="mb-7">
				<h1
					className="text-[2rem] font-semibold leading-[1.1] tracking-tight"
					style={{ color: "var(--color-text)" }}
				>
					Daniel Hurník
				</h1>
				<p
					className="text-sm mt-1.5 mb-5 font-medium"
					style={{ color: "var(--color-accent-text)" }}
				>
					{t.home.role}
				</p>
				<p className="text-sm leading-relaxed" style={{ color: "var(--color-muted)" }}>
					{t.home.bio}
				</p>
			</div>

			<dl className="m-0">
				{(Object.keys(t.home.labels) as (keyof typeof t.home.labels)[]).map((key) => (
					<div
						key={key}
						className="flex items-baseline justify-between gap-3 py-2.5"
						style={{ borderBottom: "1px dashed var(--color-border)" }}
					>
						<dt className="text-[11px] shrink-0" style={{ color: "var(--color-dim)" }}>
							{t.home.labels[key]}
						</dt>
						<dd className="text-[11px] text-right m-0" style={{ color: "var(--color-text)" }}>
							{t.home.values[key]}
						</dd>
					</div>
				))}
			</dl>

			<div
				className="flex items-center gap-1.5 mt-7 pt-5 -ml-1.5"
				style={{ borderTop: "1px solid var(--color-border)" }}
			>
				{links.map(({ href, icon, label }) => (
					<a
						key={label}
						href={href}
						target={href.startsWith("mailto:") ? undefined : "_blank"}
						rel="noopener noreferrer"
						aria-label={label}
						title={label}
						className="icon-link"
					>
						{icon}
					</a>
				))}
			</div>
		</Column>
	);
};

export default Home;
