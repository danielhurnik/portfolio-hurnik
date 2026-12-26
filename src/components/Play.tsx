import { useEffect, useRef, useState, type PointerEvent, type RefObject } from "react";
import type { Copy } from "../i18n/translations";
import type { Action } from "../scene/player";
import type { World } from "../scene/world";
import { floorNames, moveTo, nameOf } from "../tour";

const DIRECTIONS: Record<string, [number, number]> = {
	KeyW: [0, 1], KeyS: [0, -1], KeyA: [-1, 0], KeyD: [1, 0],
	ArrowUp: [0, 1], ArrowDown: [0, -1], };
/** Arrow keys turn the head, as in the classics. */
const TURNS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1 };

interface PlayProps {
	t: Copy;
	world: RefObject<World | null>;
	action: Action | null;
	/** An information panel is open, so walking away closes it. */
	reading: boolean;
	discovered: number;
	total: number;
	onLeave: () => void;
}

/** Controls for exploring the works on foot, for keyboards and for thumbs. */
export default function Play({ t, world, action, reading, discovered, total, onLeave }: PlayProps) {
	const { game } = t;
	const keys = useRef(new Set<string>());
	const [knob, setKnob] = useState<[number, number]>([0, 0]);
	const [moved, setMoved] = useState(false);
	const floors = floorNames(t);

	useEffect(() => {
		const held = keys.current;
		const send = () => {
			let [x, y, turn] = [0, 0, 0];
			for (const code of held) {
				turn += TURNS[code] ?? 0;
				x += DIRECTIONS[code]?.[0] ?? 0;
				y += DIRECTIONS[code]?.[1] ?? 0;
			}
			world.current?.setInput(x, y, held.has("ShiftLeft") || held.has("ShiftRight"), turn);
			if (x || y) setMoved(true);
		};
		const onDown = (e: KeyboardEvent) => {
			if (e.ctrlKey || e.metaKey || e.altKey) return;
			if (reading) {
				// Letters walk away from the panel. Arrows keep turning its pages.
				if (!e.code.startsWith("Key") || !DIRECTIONS[e.code]) return;
				moveTo(0);
			}
			if (DIRECTIONS[e.code] || TURNS[e.code] || e.code.startsWith("Shift")) {
				held.add(e.code);
				if (!e.code.startsWith("Shift")) e.preventDefault();
				send();
			} else if (e.repeat) return;
			else if (e.code === "KeyE") world.current?.act();
			else if (e.code === "Space" && !(e.target as HTMLElement).closest?.("a, button")) {
				e.preventDefault();
				world.current?.jump();
			} else if (/^Digit[0-4]$/.test(e.code)) {
				const number = Number(e.code.slice(5));
				world.current?.act(number === 0 ? 4 : 4 - number);
			}
		};
		const onUp = (e: KeyboardEvent) => {
			if (held.delete(e.code)) send();
		};
		const release = () => {
			held.clear();
			send();
		};
		window.addEventListener("keydown", onDown);
		window.addEventListener("keyup", onUp);
		window.addEventListener("blur", release);
		return () => {
			window.removeEventListener("keydown", onDown);
			window.removeEventListener("keyup", onUp);
			window.removeEventListener("blur", release);
		};
	}, [reading, world]);

	const push = (e: PointerEvent<HTMLDivElement>) => {
		if (e.type === "pointerdown") e.currentTarget.setPointerCapture(e.pointerId);
		else if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
		const box = e.currentTarget.getBoundingClientRect();
		const reach = box.width / 2;
		let x = (e.clientX - box.left - reach) / reach;
		let y = (e.clientY - box.top - reach) / reach;
		const length = Math.hypot(x, y);
		if (length > 1) [x, y] = [x / length, y / length];
		setKnob([x, y]);
		setMoved(true);
		world.current?.setInput(x, -y, length > 0.92);
	};
	const letGo = () => {
		setKnob([0, 0]);
		world.current?.setInput(0, 0, false);
	};

	const describe = (act: Action) => {
		switch (act.kind) {
			case "egg":
				return game.eggs[act.egg];
			case "stop":
				if (act.section === "contact") return game.call;
				return `${act.section === "experience" ? game.job : game.look} ${nameOf(t, act)}`;
			case "trolley":
				return act.up ? game.trolleyUp : game.trolleyDown;
			case "talk":
				return game.talk;
			case "cv":
				return game.cv;
			case "lift":
				return game.lift;
		}
	};

	return (
		<div className="play" data-reading={reading}>
			<div className="play-top">
				<p className="score"><strong>{discovered}/{total}</strong> {game.discovered}</p>
				<button type="button" onClick={onLeave}>{game.leave}{!reading && <kbd className="fine">Esc</kbd>}</button>
			</div>
			{!reading && (
				<>
					{action?.kind === "lift" && <span className="aim fine" aria-hidden="true" />}
					<div className="prompt">
						{action?.kind === "lift" ? (
							// Fingers tap the buttons in the cabin, which would be hidden behind a hint.
							<div className="fine">
								{action.aimed == null ? (
									<p>{game.lift}</p>
								) : (
									<button type="button" onClick={() => world.current?.act()}><kbd>E</kbd>{4 - action.aimed} {floors[action.aimed]}</button>
								)}
							</div>
						) : action ? (
							<button type="button" onClick={() => world.current?.act()}><kbd>E</kbd>{describe(action)}</button>
						) : !moved ? (
							<p><span className="fine">{game.hint}</span><span className="touch">{game.hintTouch}</span></p>
						) : null}
					</div>
					<div className="stick" aria-hidden="true" onPointerDown={push} onPointerMove={push} onPointerUp={letGo} onPointerCancel={letGo}>
						<span style={{ transform: `translate(${knob[0] * 34}px, ${knob[1] * 34}px)` }} />
					</div>
					<button className="jump" type="button" onClick={() => world.current?.jump()}>{game.jump}</button>
				</>
			)}
		</div>
	);
}
