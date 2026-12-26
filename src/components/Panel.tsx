import { useEffect, useRef, type Ref } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Footprints, Github, Linkedin, Mail, Phone, Play, X } from "lucide-react";
import type { Copy } from "../i18n/translations";
import { CONTACT, GITHUB_USER, SOCIAL } from "../consts/Profile";
import { PROJECTS } from "../consts/Projects";
import { skillGroups } from "../consts/Skills";
import { demoHref, hrefFor, nameOf, TOUR } from "../tour";

interface PanelProps {
	t: Copy;
	position: number;
	/** Missing when the 3D scene is not available. */
	onWalk?: () => void;
	ref: Ref<HTMLElement>;
}

function Job({ t, index }: { t: Copy["experience"]; index: number }) {
	const job = t.positions[index];
	return (
		<>
			<p className="when">{job.period}</p>
			<h2 tabIndex={-1}>{job.title}</h2>
			<p className="lead">{job.company}</p>
			<p className="quiet">{job.meta}</p>
			{"link" in job && (
				<a className="try" href={job.link.url} target="_blank" rel="noopener">
					<img src={job.link.preview} alt="" width={1280} height={800} decoding="async" />
					<span className="button">{job.link.label}<ArrowUpRight size={18} /></span>
				</a>
			)}
			<ul>
				{job.description.split("\n").map((line) => <li key={line}>{line.slice(2)}</li>)}
			</ul>
			<p className="quiet"><strong>{t.stack}:</strong> {job.skills.join(", ")}</p>
			<p className="quiet"><strong>{t.highlights}:</strong> {job.advancements.join(", ")}</p>
			{index === t.positions.length - 1 && (
				<div className="aside">
					<h3>{t.partTime}</h3>
					{t.partTimeJobs.map((early) => (
						<p key={early.company}>{early.role}, {early.company} <span className="quiet">({early.period})</span></p>
					))}
				</div>
			)}
		</>
	);
}

function Project({ t, index, walk, onWalk }: { t: Copy["projects"]; index: number; walk: string; onWalk?: () => void }) {
	const { title, description, points } = t.items[index];
	const { skills, github, live, status, easterEgg, demo } = PROJECTS[index];
	return (
		<>
			{status && <p className="when">{t[status]}</p>}
			<h2 tabIndex={-1}>{title}</h2>
			<p className="body">{description}</p>
			{demo && (
				<a className="try" href={demoHref(index)}>
					<img src={demo.preview} alt="" width={800} height={500} decoding="async" />
					<span className="button"><Play size={18} fill="currentColor" />{t.demo.open}</span>
				</a>
			)}
			<ul>
				{points.map((point) => <li key={point}>{point}</li>)}
			</ul>
			<p className="quiet">{skills.join(", ")}</p>
			<div className="actions">
				{easterEgg && onWalk && <button className="button" type="button" onClick={onWalk}><Footprints size={18} />{walk}</button>}
				{live && <a className="button" href={live} target="_blank" rel="noopener">{t.live}<ArrowUpRight size={18} /></a>}
				{github
					? <a className={live || demo || easterEgg ? "text-link" : "button"} href={github} target="_blank" rel="noopener">{t.code}<ArrowUpRight size={18} /></a>
					: <p className="quiet">{t.private}</p>}
				{easterEgg && (
					<a className="text-link joke-link" href="#">
						{t.live}<ArrowUpRight size={18} />
						<span className="joke">{t.joke}</span>
					</a>
				)}
			</div>
		</>
	);
}

function Skills({ t, index }: { t: Copy; index: number }) {
	const group = skillGroups[index];
	return (
		<>
			<h2 tabIndex={-1}>{t.skills.groups[group.id]}</h2>
			<ul className="skill-list">
				{group.skills.map((skill) => <li key={skill}>{skill}</li>)}
			</ul>
			<p className="quiet"><strong>{t.home.languages}:</strong> {t.home.spoken}</p>
		</>
	);
}

function Contact({ t }: { t: Copy }) {
	const { contact, home } = t;
	const ways = [
		{ icon: Mail, label: contact.emailLabel, value: CONTACT.email, href: `mailto:${CONTACT.email}` },
		{ icon: Linkedin, label: home.linkedin, value: home.name, href: SOCIAL.linkedin },
		{ icon: Github, label: home.github, value: GITHUB_USER, href: SOCIAL.github },
		{ icon: Phone, label: contact.phoneLabel, value: CONTACT.phone, href: CONTACT.phoneHref },
	];
	return (
		<>
			<h2 tabIndex={-1}>{t.sections.contact}</h2>
			<p className="body">{contact.intro}</p>
			<ul className="ways">
				{ways.map(({ icon: Icon, label, value, href }) => (
					<li key={href}>
						<a href={href} {...(href.startsWith("https") && { target: "_blank", rel: "noopener" })}>
							<Icon size={22} /><strong>{label}</strong><span>{value}</span>
						</a>
					</li>
				))}
			</ul>
		</>
	);
}

export default function Panel({ t, position, onWalk, ref }: PanelProps) {
	const content = useRef<HTMLDivElement>(null);
	const stop = TOUR[position];
	const mounted = useRef(false);

	// Move focus with the visitor, so screen readers announce the new stop.
	useEffect(() => {
		content.current?.scrollTo(0, 0);
		if (mounted.current || window.location.hash) {
			content.current?.querySelector<HTMLElement>("h2")?.focus({ preventScroll: true });
		}
		mounted.current = true;
	}, [position]);

	if (!stop) return null;
	const { section, index } = stop;
	const siblings = TOUR.filter((other) => other?.section === section);
	const previous = TOUR[position - 1];
	const next = TOUR[position + 1];

	return (
		<article className="panel" ref={ref} data-section={section}>
			<header>
				<p>{section === "experience" ? t.experience.sectionLabel : t.sections[section]}</p>
				{siblings.length > 1 && (
					<div className="steps">
						{siblings.map((other) => (
							<a
								key={hrefFor(other)}
								href={hrefFor(other)}
								aria-label={nameOf(t, other)}
								title={nameOf(t, other)}
								aria-current={other?.index === index ? "step" : undefined}
							/>
						))}
					</div>
				)}
				<a className="close" href="#" aria-label={t.tour.close} title={t.tour.close}><X size={20} /></a>
			</header>
			<div className="content" ref={content}>
				<div key={position} className="content-in">
					{section === "experience" && <Job t={t.experience} index={index} />}
					{section === "projects" && <Project t={t.projects} index={index} walk={t.game.play} onWalk={onWalk} />}
					{section === "skills" && <Skills t={t} index={index} />}
					{section === "contact" && <Contact t={t} />}
				</div>
			</div>
			<footer>
				<a href={hrefFor(previous)} aria-label={`${t.tour.previous}: ${nameOf(t, previous)}`}>
					<ArrowLeft size={18} /><span>{nameOf(t, previous)}</span>
				</a>
				{next && (
					<a href={hrefFor(next)} aria-label={`${t.tour.next}: ${nameOf(t, next)}`}>
						<span>{nameOf(t, next)}</span><ArrowRight size={18} />
					</a>
				)}
			</footer>
		</article>
	);
}
