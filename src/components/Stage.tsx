import { useEffect, useRef, type RefObject } from "react";
import type { FloorNames } from "../scene/floors";
import type { Egg } from "../scene/life";
import type { Action } from "../scene/player";
import type { SignLanguage, SignNames } from "../scene/signposts";
import type { Insets, Section, Stop, World } from "../scene/world";

// Start downloading right away, before the first render has finished.
const worldModule = import("../scene/world");

interface StageProps {
	stop: Stop;
	playing: boolean;
	/** Something covers the whole scene, so it need not be drawn. */
	resting: boolean;
	night: boolean;
	language: SignLanguage;
	names: Record<SignLanguage, SignNames>;
	floors: FloorNames;
	insets: Insets;
	labels: RefObject<Partial<Record<Section, HTMLElement | null>>>;
	worldRef: RefObject<World | null>;
	onPick: (section: Section, index: number) => void;
	onHover: (section: Section | null) => void;
	onEgg: (egg: Egg) => void;
	onAction: (action: Action | null) => void;
	onTalk: (index: number) => void;
	onTakeCv: () => void;
	onCv: () => void;
	onEscape: () => void;
	onProgress: (done: number) => void;
	onReady: () => void;
	onFail: () => void;
}

/** Hosts the 3D scene. The rest of the site works without it. */
export default function Stage(props: StageProps) {
	const canvas = useRef<HTMLCanvasElement>(null);
	const { worldRef } = props;
	const latest = useRef(props);
	useEffect(() => {
		latest.current = props;
	});

	useEffect(() => {
		let cancelled = false;
		let world: World | null = null;
		worldModule
			.then(async ({ createWorld }) => {
				if (cancelled || !canvas.current) return;
				const created = await createWorld({
					canvas: canvas.current,
					labels: () => latest.current.labels.current,
					onPick: (section, index) => latest.current.onPick(section, index),
					onHover: (section) => latest.current.onHover(section),
					onEgg: (egg) => latest.current.onEgg(egg),
					onAction: (action) => latest.current.onAction(action),
					onTalk: (index) => latest.current.onTalk(index),
					onTakeCv: () => latest.current.onTakeCv(),
					onCv: () => latest.current.onCv(),
					onEscape: () => latest.current.onEscape(),
					night: latest.current.night,
					language: latest.current.language,
					names: latest.current.names,
					floors: latest.current.floors,
					onProgress: (done) => {
						if (!cancelled) latest.current.onProgress(done);
					},
					reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
				});
				if (cancelled) return created.dispose();
				world = created;
				const p = latest.current;
				world.setNight(p.night);
				world.setLanguage(p.language);
				world.setStop(p.stop);
				world.setPlaying(p.playing);
				world.setInsets(p.insets);
				world.setResting(p.resting);
				worldRef.current = world;
				p.onReady();
			})
			.catch((error) => {
				console.warn("The 3D scene could not start.", error);
				if (!cancelled) latest.current.onFail();
			});
		return () => {
			cancelled = true;
			world?.dispose();
			worldRef.current = null;
		};
	}, [worldRef]);

	useEffect(() => worldRef.current?.setStop(props.stop), [props.stop, worldRef]);
	useEffect(() => worldRef.current?.setPlaying(props.playing), [props.playing, worldRef]);
	useEffect(() => worldRef.current?.setNight(props.night), [props.night, worldRef]);
	useEffect(() => worldRef.current?.setLanguage(props.language), [props.language, worldRef]);
	useEffect(() => worldRef.current?.setInsets(props.insets), [props.insets, worldRef]);

	useEffect(() => worldRef.current?.setResting(props.resting), [props.resting, worldRef]);

	return <canvas ref={canvas} className="stage" aria-hidden="true" />;
}
