import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ArrowUpRight, BatteryFull, Signal, Wifi, X } from "lucide-react";
import type { Copy } from "../i18n/translations";
import { PROJECTS } from "../consts/Projects";
import { closeDemo } from "../tour";

/** The phone with its edge and side buttons, in pixels. It shrinks as a whole when the window is low. */
const PHONE = { width: 420, height: 874 };

/** Phone apps are used inside a phone. On a real phone the styles drop it and the app fills the screen. */
function Phone({ paper, children }: { paper: string; children: ReactNode }) {
	const space = useRef<HTMLDivElement>(null);
	const [scale, setScale] = useState(1);
	const [now, setNow] = useState(() => new Date());
	useEffect(() => {
		const observer = new ResizeObserver(([{ contentRect }]) =>
			setScale(Math.min(1, (contentRect.height - 28) / PHONE.height, (contentRect.width - 28) / PHONE.width)),
		);
		if (space.current) observer.observe(space.current);
		const clock = setInterval(() => setNow(new Date()), 5000);
		return () => {
			observer.disconnect();
			clearInterval(clock);
		};
	}, []);
	const marks = parseInt(paper.slice(1, 3), 16) > 128 ? "#1c1f22" : "#f5f5f5";
	return (
		<div className="phone-space" ref={space}>
			<div className="phone" style={{ "--scale": scale, "--paper": paper, "--marks": marks } as CSSProperties}>
				<div className="glass">
					<div className="status" aria-hidden="true">
						<span>{now.getHours()}:{String(now.getMinutes()).padStart(2, "0")}</span>
						<i />
						<span><Signal size={16} strokeWidth={3} /><Wifi size={17} strokeWidth={2.6} /><BatteryFull size={23} /></span>
					</div>
					{children}
					<div className="home" aria-hidden="true" />
				</div>
			</div>
		</div>
	);
}

/** A project that runs inside the portfolio, in a window of its own. */
export default function Demo({ t, index }: { t: Copy["projects"]; index: number }) {
	const dialog = useRef<HTMLDialogElement>(null);
	const [loaded, setLoaded] = useState(false);
	const { title } = t.items[index];
	const guide = t.demo.guides[index];
	const { demo } = PROJECTS[index];

	useEffect(() => {
		const element = dialog.current;
		element?.showModal();
		return () => element?.close();
	}, []);

	if (!demo || !guide) return null;
	const steps = (
		<ol>
			{guide.steps.map((step) => <li key={step}>{step}</li>)}
		</ol>
	);
	const app = <iframe src={demo.url} title={`${title}, ${t.demo.name}`} onLoad={() => setLoaded(true)} />;
	return (
		<dialog
			ref={dialog}
			className="demo"
			aria-label={`${title}, ${t.demo.name}`}
			onCancel={(e) => {
				e.preventDefault();
				closeDemo();
			}}
		>
			<header>
				<h2>{title}</h2>
				<a className="text-link" href={demo.url} target="_blank" rel="noopener">{t.demo.newTab}<ArrowUpRight size={18} /></a>
				<button className="close" type="button" aria-label={t.demo.close} title={t.demo.close} onClick={closeDemo}><X size={20} /></button>
			</header>
			<details className="guide">
				<summary>{t.demo.steps}</summary>
				{steps}
			</details>
			<aside className="guide">
				<h3>{t.demo.steps}</h3>
				{steps}
				<p className="quiet">{guide.note}</p>
			</aside>
			<div className="screen">
				{!loaded && <p role="status">{t.demo.loading}</p>}
				{demo.paper ? <Phone paper={demo.paper}>{app}</Phone> : app}
			</div>
		</dialog>
	);
}
