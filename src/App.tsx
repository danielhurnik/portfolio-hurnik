import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { FileText, Footprints, Github, Mail, Moon, Sun } from "lucide-react";
import { translations } from "./i18n/translations";
import { CONTACT, SOCIAL } from "./consts/Profile";
import { PROJECTS } from "./consts/Projects";
import type { Egg } from "./scene/life";
import type { Action } from "./scene/player";
import type { Insets, Section, World } from "./scene/world";
import { cvHref, floorNames, hrefFor, moveTo, SECTIONS, TOUR, useOpenCv, useOpenDemo, useTourPosition } from "./tour";
import Cv from "./components/Cv";
import Demo from "./components/Demo";
import Panel from "./components/Panel";
import Play from "./components/Play";
import Stage from "./components/Stage";

const EGG_COUNT = 5;
type Toast = { egg: Egg } | { talk: number } | "cv" | "complete";
/** Every stop of the tour and every easter egg can be discovered on foot. */
const TOTAL = TOUR.length - 1 + EGG_COUNT;
const SIGN_NAMES = { en: translations.en.sections, cs: translations.cs.sections };
const FLOOR_NAMES = { en: floorNames(translations.en), cs: floorNames(translations.cs) };
/** The first stop of every section. */
const REHEARSED = SECTIONS.map((section) => TOUR.findIndex((stop) => stop?.section === section));
const NO_INSETS: Insets = { top: 0, right: 0, bottom: 0, left: 0 };

export default function App() {
	const root = document.documentElement;
	const [language, setLanguage] = useState<keyof typeof translations>(root.lang === "cs" ? "cs" : "en");
	const [night, setNight] = useState(root.dataset.theme === "dark");
	const [insets, setInsets] = useState(NO_INSETS);
	const [ready, setReady] = useState(false);
	const [hovered, setHovered] = useState<Section | null>(null);
	const [found, setFound] = useState<Egg[]>([]);
	const [toast, setToast] = useState<Toast | null>(null);
	const [failed, setFailed] = useState(false);
	const [waited, setWaited] = useState(false);
	const [playing, setPlaying] = useState(false);
	const [action, setAction] = useState<Action | null>(null);
	const [visited, setVisited] = useState<string[]>([]);
	const position = useTourPosition();
	const demo = useOpenDemo();
	const cv = useOpenCv();
	const covered = demo !== null || cv;
	const stop = TOUR[position];
	const t = translations[language];
	const { home, nav, tour, sections } = t;

	const world = useRef<World | null>(null);
	const labels = useRef<Partial<Record<Section, HTMLElement | null>>>({});
	const panel = useRef<HTMLElement>(null);
	const hero = useRef<HTMLDivElement>(null);
	const dock = useRef<HTMLElement>(null);
	const loader = useRef<HTMLDivElement>(null);

	// Nobody waits longer than this for the 3D scene. It appears behind the text once it is ready.
	useEffect(() => {
		const timer = setTimeout(() => setWaited(true), 8000);
		return () => clearTimeout(timer);
	}, []);

	// Pictures wait in the cache, so none of them arrives while the camera is moving.
	useEffect(() => {
		if (!ready) return;
		const jobs = translations[language].experience.positions.flatMap((job) => ("link" in job ? [job.link.preview] : []));
		for (const src of [...jobs, ...PROJECTS.flatMap(({ demo }) => (demo ? [demo.preview] : []))]) new Image().src = src;
	}, [ready, language]);

	useEffect(() => {
		root.lang = language;
		root.dataset.theme = night ? "dark" : "light";
		try {
			localStorage.setItem("language", language);
			localStorage.setItem("theme", root.dataset.theme);
		} catch {
			// Preferences still apply for this visit if storage is blocked.
		}
	}, [language, night, root]);

	// Tell the camera how much of the screen the interface covers.
	useLayoutEffect(() => {
		const measure = () => {
			const { innerWidth: w, innerHeight: h } = window;
			const narrow = w < 760;
			const bottom = dock.current ? h - dock.current.getBoundingClientRect().top : 0;
			if (panel.current) {
				const box = panel.current.getBoundingClientRect();
				setInsets(narrow ? { top: 56, right: 0, bottom: h - box.top, left: 0 } : { top: 40, right: w - box.left, bottom, left: 0 });
			} else if (hero.current) {
				const box = hero.current.getBoundingClientRect();
				setInsets(narrow ? { top: box.bottom, right: 0, bottom, left: 0 } : { top: 20, right: 0, bottom: bottom * 0.6, left: box.right * 0.66 });
			} else setInsets({ top: 40, right: 0, bottom, left: 0 });
		};
		measure();
		const observer = new ResizeObserver(measure);
		if (panel.current) observer.observe(panel.current);
		if (hero.current) observer.observe(hero.current);
		window.addEventListener("resize", measure);
		return () => {
			observer.disconnect();
			window.removeEventListener("resize", measure);
		};
	}, [position, language, playing]);

	const leave = () => {
		setPlaying(false);
		moveTo(0);
	};

	// Arrow keys step through the tour, Escape returns to the overview.
	useEffect(() => {
		// An open demo or CV has the keyboard and the wheel to itself.
		if (covered) return;
		const onKey = (e: KeyboardEvent) => {
			if (e.ctrlKey || e.metaKey || e.altKey) return;
			if (e.key === "Escape") {
				// Holding the key down closes one thing, not everything.
				if (e.repeat) return;
				if (playing && position === 0) setPlaying(false);
				return moveTo(0);
			}
			if (playing && position === 0) return;
			if (!playing && ready && position === 0 && /^Key[WASD]$/.test(e.code)) return setPlaying(true);
			if (e.key === "ArrowRight" || e.key === "PageDown") moveTo(position + 1);
			if (e.key === "ArrowLeft" || e.key === "PageUp") moveTo(position - 1);
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [position, playing, ready, covered]);

	// One scroll gesture moves one stop, unless the panel itself can scroll.
	const wheel = useRef({ total: 0, last: 0, lockedUntil: 0 });
	useEffect(() => {
		if (covered) return;
		const onWheel = (e: WheelEvent) => {
			if (e.ctrlKey) return;
			if (playing && position === 0) return world.current?.zoom(Math.sign(e.deltaY) * 0.08);
			const content = (e.target as HTMLElement).closest?.(".content");
			if (content && content.scrollHeight > content.clientHeight + 2) return;
			const now = performance.now();
			const w = wheel.current;
			if (now - w.last > 180) w.total = 0;
			w.last = now;
			if (now < w.lockedUntil) return;
			w.total += Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
			if (Math.abs(w.total) < 40) return;
			moveTo(position + Math.sign(w.total));
			w.total = 0;
			w.lockedUntil = now + 850;
		};
		window.addEventListener("wheel", onWheel, { passive: true });
		return () => window.removeEventListener("wheel", onWheel);
	}, [position, playing, covered]);

	const discover = (eggs: Egg[], stops: string[], message: Toast | null) => {
		const everything = eggs.length + stops.length === TOTAL && found.length + visited.length < TOTAL;
		if (everything || (eggs.length === EGG_COUNT && found.length < EGG_COUNT)) world.current?.celebrate();
		setFound(eggs);
		setVisited(stops);
		setToast(everything ? "complete" : message);
	};
	const findEgg = (egg: Egg) => discover(found.includes(egg) ? found : [...found, egg], visited, { egg });
	useEffect(() => {
		if (!toast) return;
		const timer = setTimeout(() => setToast(null), 7000);
		return () => clearTimeout(timer);
	}, [toast]);

	const pick = (section: Section, index: number) => {
		const href = hrefFor({ section, index });
		if (playing) discover(found, visited.includes(href) ? visited : [...visited, href], null);
		window.location.hash = href;
	};

	return (
		<div className="app" data-view={stop ? "stop" : playing ? "play" : "overview"} data-ready={ready}>
			<a className="skip" href={hrefFor(TOUR[1])}>{nav.skip}</a>
			<Stage
				stop={stop}
				playing={playing}
				resting={covered}
				night={night}
				language={language}
				names={SIGN_NAMES}
				floors={FLOOR_NAMES}
				insets={insets}
				labels={labels}
				worldRef={world}
				onPick={pick}
				onHover={setHovered}
				onEgg={findEgg}
				onAction={setAction}
				onTalk={(talk) => setToast({ talk })}
				onTakeCv={() => setToast("cv")}
				onCv={() => { window.location.hash = cvHref(null); }}
				onEscape={leave}
				onProgress={(done) => loader.current?.style.setProperty("--done", String(done))}
				onReady={() => setReady(true)}
				onFail={() => setFailed(true)}
			/>

			<div className="loader" ref={loader} role="status" data-open={ready || failed || waited}>
				<p className="big-name">{home.name}</p>
				<div className="gauge" />
				<p>{home.loading}</p>
			</div>

			{/* The first panel a browser draws holds up the 3D scene, so one of each kind is drawn while nobody can tell. */}
			{!(ready || failed || waited) && (
				<div className="rehearsal" aria-hidden="true" inert>
					{REHEARSED.map((at) => <Panel key={at} t={t} position={at} ref={null} />)}
				</div>
			)}

			<header className="bar">
				<a className="name" href="#" aria-label={`${home.name}, ${tour.overview}`}>{home.name}</a>
				<div className="controls">
					<a className="cv" href={cvHref(stop)}>{home.resumeRead}</a>
					<div className="languages">
						{(["en", "cs"] as const).map((code) => (
							<button key={code} type="button" lang={code} aria-pressed={language === code} onClick={() => setLanguage(code)}>
								{nav[code]}
							</button>
						))}
					</div>
					<button className="sky-switch" type="button" aria-label={night ? nav.light : nav.dark} title={night ? nav.light : nav.dark} onClick={() => setNight(!night)}>
						{night ? <Sun size={20} /> : <Moon size={20} />}
					</button>
				</div>
			</header>

			<main>
				{!stop && !playing && (
					<div className="hero" ref={hero}>
						<h1>{home.name}</h1>
						<div className="intro">
							<p className="role">{home.role}</p>
							<p className="bio">{home.bio}</p>
						</div>
						<div className="actions">
							{!failed && (
								<button className="button" type="button" disabled={!ready} onClick={() => setPlaying(true)}>
									<Footprints size={18} />{t.game.play}
								</button>
							)}
							<a className={failed ? "button" : "text-link"} href={cvHref(null)}><FileText size={18} />{home.resumeRead}</a>
							<a className="text-link" href={`mailto:${CONTACT.email}`}><Mail size={18} />{t.contact.emailLabel}</a>
							<a className="text-link" href={SOCIAL.github}><Github size={18} />{home.github}</a>
						</div>
					</div>
				)}
				{/* Signs that follow the landmarks. The bar below offers the same links to keyboards. */}
				<div className="signs" aria-hidden="true">
					{SECTIONS.map((section) => (
						<a
							key={section}
							ref={(element) => { labels.current[section] = element; }}
							className="sign"
							data-hovered={hovered === section}
							href={hrefFor({ section, index: 0 })}
							tabIndex={-1}
						>
							{sections[section]}
						</a>
					))}
				</div>
				{stop && <Panel t={t} position={position} ref={panel} onWalk={failed ? undefined : () => { setPlaying(true); moveTo(0); }} />}
				{demo !== null && <Demo key={demo} t={t.projects} index={demo} />}
				{cv && <Cv t={home} />}
			</main>

			<div className="toast" role="status">
				{toast && (
					<p key={JSON.stringify(toast)}>
						{toast === "cv" ? t.game.cvTaken : toast === "complete" ? t.game.complete : "talk" in toast ? t.game.talks[toast.talk] : (
							<>
								{t.eggs[toast.egg]}{found.length === EGG_COUNT && ` ${t.eggs.all}`}
								<strong>{found.length}/{EGG_COUNT} {t.eggs.found}</strong>
							</>
						)}
					</p>
				)}
			</div>

			{playing && (
				<Play t={t} world={world} action={action} reading={stop !== null} discovered={found.length + visited.length} total={TOTAL} onLeave={leave} />
			)}

			<nav className="dock" ref={dock} aria-label={nav.sections}>
				{!stop && !playing && <p className="hint"><span className="fine">{tour.hint}</span><span className="touch">{tour.hintTouch}</span></p>}
				<div>
					{SECTIONS.map((section) => (
						<a key={section} href={hrefFor({ section, index: 0 })} aria-current={stop?.section === section ? "true" : undefined}>
							{sections[section]}
						</a>
					))}
				</div>
			</nav>
		</div>
	);
}
