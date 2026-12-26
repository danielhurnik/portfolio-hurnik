import * as THREE from "three";
import { buildChair, buildDecor } from "./decor";
import { buildDeskMat, MAT } from "./deskMat";
import { buildDrinks } from "./drinks";
import { buildKeyboard, buildMouse } from "./keyboard";
import { Kit, type Materials, Smooth, type V3 } from "./kit";
import { HEADFRAME_X, LEVELS, person, STOVE_X, TRACK_Z, TRAIN_X, WAGON_X } from "./models";
import { buildVisitorProps, DUCK, TALKERS } from "./player";
import type { Stop } from "./world";

export type Egg = "cat" | "duck" | "permon" | "whistle" | "ufo";
export const EGGS: Egg[] = ["cat", "duck", "permon", "whistle", "ufo"];

const LIFT: [number, number] = [5.3, 2.75];
/** Where the workstations stand, and the way their screens face. */
const DESK: [number, number] = [-0.35, 3.45];
const DESK_TURN = 1.12;
export const SPOT: [number, number] = [DESK[0] + Math.sin(DESK_TURN) * 1.06, DESK[1] + Math.cos(DESK_TURN) * 1.06 - 0.2];

/**
 * The way of the visitors: x, y, z and size. The sky is painted on the walls of the yard, so
 * they stay in front of those and look far away by being small. The last stop is where they hover.
 */
const UFO_ROUTE: [number, number, number, number][] = [[37, 19, -18.5, 0.05], [-17, 27, -19, 0.2], [32, 21, -18.5, 0.42], [24, 29, -9, 1]];
/** Where they vanish to when they leave. */
const UFO_AWAY = [-8, 38, -19, 0.03];
const DART = 0.95;
const PAUSE = 0.35;
const ARRIVAL = (UFO_ROUTE.length - 1) * (DART + PAUSE) - PAUSE;
const DEPARTURE = 1.4;
/** How long they wave back before they go. */
const GREETING = 1.9;

/** A worker with moving arms and legs. Faces +z. */
function buildWorker(m: Materials, jacket: THREE.Material, helmet: THREE.Material, backpack?: THREE.Material) {
	const group = new THREE.Group();
	const body = new Kit().cyl(jacket, 0.25, 0.3, 0.72, [0, 1.16, 0], 10).cyl(m.paper, 0.293, 0.298, 0.07, [0, 1.02, 0], 10);
	body
		.put(m.skin, new THREE.SphereGeometry(0.2, 12, 9), [0, 1.7, 0])
		.put(helmet, new THREE.SphereGeometry(0.245, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2), [0, 1.74, -0.01])
		.box(helmet, [0.34, 0.04, 0.2], [0, 1.76, 0.2])
		.box(m.steelDark, [0.04, 0.05, 0.02], [-0.07, 1.7, 0.195])
		.box(m.steelDark, [0.04, 0.05, 0.02], [0.07, 1.7, 0.195]);
	group.add(body.build());
	const pack = backpack && new Kit().box(backpack, [0.38, 0.5, 0.2], [0, 1.24, -0.32]).box(m.yellow, [0.24, 0.16, 0.06], [0, 1.16, -0.44]).build();
	if (pack) group.add(pack);
	// Daniel is the one with the backpack, and he never works without his headphones.
	if (backpack) {
		const headphones = new Kit().put(m.coal, new THREE.TorusGeometry(0.272, 0.021, 10, 36, Math.PI), [0, 1.72, -0.03]);
		for (const side of [-1, 1])
			headphones
				.cyl(m.coal, 0.088, 0.088, 0.06, [side * 0.25, 1.69, -0.03], 24, [0, 0, Math.PI / 2])
				.cyl(m.steelDark, 0.076, 0.076, 0.05, [side * 0.212, 1.69, -0.03], 24, [0, 0, Math.PI / 2])
				.cyl(m.concrete, 0.05, 0.05, 0.006, [side * 0.282, 1.69, -0.03], 24, [0, 0, Math.PI / 2]);
		group.add(headphones.build());
	}
	const limb = (mat: THREE.Material, end: THREE.Material, width: number, length: number, at: V3) => {
		const part = new Kit().box(mat, [width, length, width], [0, -length / 2, 0]).box(end, [width * 1.1, 0.13, width * 1.5], [0, -length, width * 0.2]).build();
		part.position.set(...at);
		group.add(part);
		return part;
	};
	const legs = [-0.13, 0.13].map((x) => {
		const thigh = new Kit().box(m.denim, [0.19, 0.45, 0.19], [0, -0.195, 0]).build();
		thigh.position.set(x, 0.84, 0);
		const shin = new Kit().box(m.denim, [0.185, 0.43, 0.185], [0, -0.185, 0]).box(m.steelDark, [0.209, 0.13, 0.285], [0, -0.39, 0.038]).build();
		shin.position.y = -0.39;
		thigh.add(shin);
		group.add(thigh);
		return { thigh, shin };
	});
	const arms = [-0.34, 0.34].map((x) => limb(jacket, m.skin, 0.14, 0.58, [x, 1.46, 0]));
	return {
		group,
		/** `stride` 0..1 is how much the worker walks, `work` 0..1 how much they type, `sit` 0..1 how far they have sat down. */
		pose(time: number, stride: number, work: number, sit = 0) {
			const swing = Math.sin(time * 9) * 0.7 * stride;
			legs.forEach(({ thigh, shin }, i) => {
				thigh.rotation.x = (i ? -swing : swing) - (sit * Math.PI) / 2;
				shin.rotation.x = (sit * Math.PI) / 2;
			});
			// Whoever sits hangs the backpack over the chair.
			if (pack) pack.visible = sit < 0.5;
			// Whoever types at a desk brings both hands together over the keyboard.
			const [lift, tap] = [1.25 + sit * 0.25, 0.1 - sit * 0.05];
			// Every now and then the right hand goes to the mouse.
			const mouse = sit * THREE.MathUtils.smoothstep(Math.sin(time * 0.55), 0.35, 0.6);
			arms[0].rotation.set(-swing - work * (lift + Math.sin(time * 13) * tap * (1 - mouse)), work * sit * (0.28 - mouse * (0.4 + Math.sin(time * 2.6) * 0.035)), 0, "YXZ");
			arms[1].rotation.set(swing - work * (lift + Math.cos(time * 11) * tap), work * sit * -0.28, 0, "YXZ");
			group.position.y += Math.abs(Math.sin(time * 9)) * 0.05 * stride - sit * 0.4;
		},
		/** Raises an arm above the head and waves it. Goes after `pose`. */
		wave(time: number, amount: number) {
			arms[0].rotation.x *= 1 - amount;
			// The shoulder comes along, so the sleeve stays on the body.
			arms[0].position.set(-0.34 + amount * 0.14, 1.46 - amount * 0.04, 0);
			arms[0].rotation.z = -amount * (2.6 + Math.sin(time * 10) * 0.32);
		},
	};
}

/** What the job on each platform was about. */
function buildStations(m: Materials, kit: Kit) {
	const desk = (width: number) => {
		kit.box(m.wood, [width, 0.08, 0.7], [0, 0.95, 0]);
		for (const x of [-width / 2 + 0.08, width / 2 - 0.08]) kit.box(m.steelDark, [0.07, 0.92, 0.6], [x, 0.46, 0]);
	};
	const screen = (x: number, y: number, w: number, h: number, turn = 0) => {
		kit.box(m.steelDark, [w + 0.08, h + 0.08, 0.06], [x, y, -0.15], [0, turn, 0]);
		kit.box(m.screen, [w, h, 0.02], [x + Math.sin(turn) * 0.04, y, -0.11], [0, turn, 0]);
		kit.beam(m.steelDark, [x, 0.98, -0.18], [x, y - h / 2, -0.18], 0.07);
	};
	const code = (x: number, y: number, rows: number, seed: number) => {
		for (let i = 0; i < rows; i++) {
			const w = 0.16 + ((i * 7 + seed * 3) % 5) * 0.07;
			kit.box([m.codeA, m.codeB, m.codeC][(i + seed) % 3], [w, 0.035, 0.02], [x - 0.27 + w / 2 + (i % 3) * 0.07, y - i * 0.085, -0.095]);
		}
	};
	const colleague = (x: number, z: number, level: number, turn: number, jacket: THREE.Material, helmet: THREE.Material = m.yellow) => {
		const worker = buildWorker(m, jacket, helmet);
		worker.group.position.set(x, LEVELS[level] + 0.13, z);
		worker.group.rotation.y = turn;
		return worker;
	};

	// ITIXO: two screens of code and an AI assistant.
	kit.place(DESK[0], LEVELS[0] + 0.13, DESK[1], DESK_TURN);
	desk(1.7);
	screen(-0.4, 1.45, 0.68, 0.62);
	screen(0.42, 1.45, 0.68, 0.62);
	code(-0.4, 1.68, 6, 1);
	code(0.42, 1.68, 6, 2);
	kit.place(-1.9, LEVELS[0] + 0.13, 3.2, 0.5);
	kit.box(m.teal, [0.56, 0.56, 0.42], [0, 0.72, 0]);
	kit.box(m.paper, [0.5, 0.38, 0.4], [0, 1.26, 0]);
	kit.box(m.steelDark, [0.4, 0.2, 0.03], [0, 1.28, 0.2]);
	for (const x of [-0.1, 0.1]) kit.box(m.signalGreen, [0.08, 0.08, 0.02], [x, 1.29, 0.22]);
	kit.beam(m.steelDark, [0, 1.45, 0], [0, 1.68, 0], 0.04);
	kit.box(m.signal, [0.09, 0.09, 0.09], [0, 1.7, 0]);
	for (const x of [-0.18, 0.18]) kit.cyl(m.steelDark, 0.2, 0.2, 0.12, [x, 0.2, 0], 12, [0, 0, Math.PI / 2]);
	kit.box(m.steelDark, [0.3, 0.3, 0.3], [0, 0.36, 0]);

	// Freelance: Daniel's desk at home, with a big display, coffee, a plant and a parasol. Own boss, own weather.
	kit.place(DESK[0], LEVELS[1] + 0.13, DESK[1], DESK_TURN);
	desk(1.6);
	screen(0.12, 1.5, 1.08, 0.62);
	kit.box(m.steelDark, [0.2, 0.58, 0.012], [-0.3, 1.5, -0.1]);
	for (let i = 0; i < 6; i++) kit.box(i === 2 ? m.codeB : m.codeA, [0.1 + ((i * 3) % 4) * 0.015, 0.02, 0.012], [-0.32 + (i % 2) * 0.02, 1.73 - i * 0.055, -0.092]);
	code(0.12, 1.73, 6, 4);
	for (const side of [-1, 1]) kit.beam(m.coal, [0.12, 1.008, -0.2], [0.12 + side * 0.34, 1.008, -0.03], 0.034);
	kit.cyl(m.rust, 0.07, 0.06, 0.15, [0.68, 1.07, -0.22], 10);
	kit.cyl(m.brick, 0.13, 0.1, 0.24, [-0.64, 1.11, -0.18], 8);
	for (let i = 0; i < 5; i++) kit.put(m.leaf, new THREE.ConeGeometry(0.06, 0.45, 4), [-0.64 + Math.cos(i * 1.3) * 0.08, 1.4, -0.18 + Math.sin(i * 1.3) * 0.08], [Math.sin(i * 1.3) * 0.45, 0, -Math.cos(i * 1.3) * 0.45]);
	kit.beam(m.wood, [-0.85, 0, -0.25], [-0.85, 2.75, -0.25], 0.07);
	for (let i = 0; i < 8; i++) {
		const a = (i / 8) * Math.PI * 2;
		const slice = new THREE.ConeGeometry(1.25, 0.5, 3, 1, true, a, Math.PI / 4);
		kit.put(i % 2 ? m.paper : m.rust, slice, [-0.85, 2.75, -0.25]);
	}

	// First Information Systems: a control room for a large platform.
	kit.place(DESK[0], LEVELS[2] + 0.13, DESK[1], DESK_TURN);
	desk(2);
	screen(-0.68, 1.42, 0.6, 0.5, 0.25);
	screen(0, 1.5, 0.66, 0.62);
	screen(0.68, 1.42, 0.6, 0.5, -0.25);
	for (let i = 0; i < 5; i++) {
		const h = 0.12 + ((i * 3) % 5) * 0.075;
		kit.box(i === 3 ? m.codeB : m.codeA, [0.08, h, 0.02], [-0.22 + i * 0.11, 1.25 + h / 2, -0.09]);
	}

	// Webdevel: a computer that has seen a few websites, and its case under the desk.
	kit.place(DESK[0], LEVELS[3] + 0.13, DESK[1], DESK_TURN);
	desk(1.6);
	kit.box(m.paper, [0.98, 0.7, 0.09], [0, 1.5, -0.15]);
	kit.box(m.screen, [0.88, 0.52, 0.02], [0, 1.54, -0.1]);
	kit.box(m.blue, [0.88, 0.06, 0.025], [0, 1.77, -0.098]);
	kit.box(m.steelDark, [0.1, 0.22, 0.05], [0, 1.1, -0.18]);
	kit.box(m.steelDark, [0.36, 0.03, 0.24], [0, 1.005, -0.15]);
	code(-0.12, 1.69, 5, 3);
	kit.box(m.codeA, [0.24, 0.3, 0.02], [0.28, 1.54, -0.095]);
	kit.box(m.paper, [0.56, 0.03, 0.19], [0, 1.005, 0.16]);
	for (let row = 0; row < 3; row++) kit.box(m.concrete, [0.5, 0.012, 0.035], [0, 1.026, 0.11 + row * 0.048]);
	kit.box(m.paper, [0.22, 0.5, 0.48], [0.58, 0.27, 0]);
	kit.box(m.blue, [0.16, 0.03, 0.02], [0.58, 0.44, 0.245]);
	kit.cyl(m.blue, 0.06, 0.05, 0.13, [-0.58, 1.06, 0.1], 14);
	kit.place(0, 0, 0);

	return [
		colleague(-2.75, 3.5, 2, 1.4, m.teal),
		colleague(-1.85, 3.7, 2, 2.6, m.hivis),
		colleague(-1.2, 3.05, 3, -1.1, m.hivis),
		colleague(3.3, 4.7, 3, -2.4, m.teal),
	];
}

const CAT_LEG = 0.35;

/** Sits by default, and gets up on four legs to walk. */
function buildCat(m: Materials) {
	const group = new THREE.Group();
	const part = (kit: Kit) => {
		const made = kit.build();
		group.add(made);
		return made;
	};
	const torso = part(
		new Kit()
			.add(m.fur, new THREE.SphereGeometry(0.26, 14, 10), new THREE.Matrix4().makeScale(0.92, 1.25, 1.05))
			.put(m.paper, new THREE.SphereGeometry(0.12, 10, 8), [0, 0.12, 0.21]),
	);
	const face = new Kit()
		.put(m.fur, new THREE.SphereGeometry(0.2, 14, 10))
		.put(m.fur, new THREE.ConeGeometry(0.075, 0.16, 4), [-0.11, 0.2, -0.02], [0, 0, 0.18])
		.put(m.fur, new THREE.ConeGeometry(0.075, 0.16, 4), [0.11, 0.2, -0.02], [0, 0, -0.18])
		.box(m.blossom, [0.04, 0.03, 0.02], [0, -0.03, 0.195]);
	for (const x of [-0.08, 0.08]) {
		face.put(m.signalGreen, new THREE.SphereGeometry(0.038, 8, 6), [x, 0.03, 0.165]);
		face.box(m.steelDark, [0.014, 0.05, 0.02], [x, 0.03, 0.2]);
	}
	const head = part(face);
	const legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([side, front]) => ({
		side,
		front: front > 0,
		// Diagonal pairs step together.
		phase: side * front > 0 ? 0 : Math.PI,
		leg: part(new Kit().cyl(m.fur, 0.065, 0.045, CAT_LEG, [0, -CAT_LEG / 2, 0], 8).put(m.paper, new THREE.SphereGeometry(0.066, 8, 6), [0, -CAT_LEG, 0.02])),
	}));
	const tail = part(new Kit().pipe(m.fur, [[0, 0, 0], [0.22, 0.03, -0.08], [0.42, 0.16, -0.06], [0.46, 0.38, 0]], 0.05, 12, 6).put(m.fur, new THREE.SphereGeometry(0.05, 8, 6), [0.46, 0.38, 0]));
	group.scale.setScalar(1.35);

	const mix = THREE.MathUtils.lerp;
	return {
		group,
		/** `up` goes from sitting to standing, `reach` is how far the legs swing. */
		pose(elapsed: number, up: number, stride: number, reach: number) {
			torso.position.set(0, mix(0.3, 0.46, up) + Math.abs(Math.sin(stride)) * reach * 0.04, mix(-0.05, -0.03, up));
			torso.rotation.x = up * 1.45;
			torso.scale.set(mix(1, 0.78, up), mix(1, 1.12, up), mix(1, 0.74, up));
			head.position.set(0, mix(0.72, 0.74, up) + Math.sin(stride * 2) * reach * 0.02, mix(0.1, 0.4, up));
			for (const { leg, side, front, phase } of legs) {
				const swing = stride + phase;
				if (front) leg.position.set(side * mix(0.08, 0.11, up), 0.4, mix(0.18, 0.2, up));
				else leg.position.set(side * mix(0.18, 0.11, up), mix(0.08, 0.4, up), mix(-0.22, -0.27, up));
				leg.rotation.x = (front ? 0 : mix(-1.5, 0, up)) - Math.sin(swing) * reach;
				// The paw comes off the ground on its way forward.
				leg.scale.y = 1 - Math.max(0, Math.cos(swing)) * Math.min(1, reach * 2) * 0.22;
			}
			tail.position.set(mix(0.1, 0, up), mix(0.08, 0.5, up), mix(-0.22, -0.34, up));
			tail.rotation.y = (up * Math.PI) / 2 + Math.sin(elapsed * 1.8) * mix(0.5, 0.25, up);
		},
	};
}

/** What the people and the cat need to know about the visitor. */
export interface Visitor {
	x: number;
	y: number;
	z: number;
	talking: number | null;
	cat: { x: number; y: number; z: number; turn: number; pace: number; stride: number; reach: number };
}

/** Everyone and everything that lives at the works. */
export function createLife(m: Materials, train: THREE.Object3D) {
	const group = new THREE.Group();
	const kit = new Kit();
	const crew = buildStations(m, kit);
	buildVisitorProps(m, kit);
	group.add(...crew.map((worker) => worker.group));

	// Daniel: white helmet, blue jacket, backpack.
	const me = buildWorker(m, m.jacket, m.paper, m.rust);
	me.group.scale.setScalar(1.12);
	group.add(me.group);
	// For the visitor every platform is a moment in time, with its own Daniel at work.
	const selves = LEVELS.map((y) => {
		const self = buildWorker(m, m.jacket, m.paper, m.rust);
		self.group.scale.setScalar(1.12);
		self.group.rotation.y = DESK_TURN - Math.PI;
		self.group.position.set(SPOT[0], y + 0.13, SPOT[1]);
		group.add(self.group);
		return self;
	});

	const chairs = LEVELS.map((y) => {
		const chair = buildChair(m);
		chair.group.position.set(SPOT[0], y + 0.13, SPOT[1]);
		group.add(chair.group);
		return chair;
	});
	const onDesk = (thing: THREE.Object3D, level: number, x: number, z: number, lift = 0) => {
		thing.position.set(DESK[0] + x * Math.cos(DESK_TURN) + z * Math.sin(DESK_TURN), LEVELS[level] + 0.13 + 0.99 + lift, DESK[1] - x * Math.sin(DESK_TURN) + z * Math.cos(DESK_TURN));
		thing.rotation.y = DESK_TURN;
		group.add(thing);
	};
	onDesk(buildDeskMat(m), 1, 0.13, 0.112);
	// The same keyboard at home and at both jobs, in front of whoever sits there.
	const keyboard = buildKeyboard(m);
	for (const level of [1, 0, 2]) onDesk(level === 1 ? keyboard : keyboard.clone(), level, 0.18, 0.17, level === 1 ? MAT : 0);
	LEVELS.forEach((_, level) => onDesk(buildMouse(m, level === 3 ? m.paper : m.coal), level, 0.635, 0.19, level === 1 ? MAT : 0));
	const drinks = buildDrinks(m, LEVELS.map((y) => [DESK[0], y + 0.13, DESK[1], DESK_TURN]));
	group.add(drinks.group);
	const decor = buildDecor(m);
	group.add(decor.group);

	// Those who say hi, and wave back.
	const talkers = TALKERS.map(([x, z, turn], i) => {
		const worker = buildWorker(m, i === 3 ? m.teal : m.hivis, m.yellow);
		worker.group.position.set(x, 0.1, z);
		worker.group.rotation.y = turn;
		group.add(worker.group);
		return worker;
	});
	const greeted = { index: -1, since: 99 };
	// From afar nobody sees them move, so there they are a single piece.
	const figures = new Kit();
	TALKERS.forEach(([x, z, turn], i) => person(figures, m, i === 3 ? m.teal : m.hivis, [x, 0.1, z], turn));
	const standIns = figures.build();
	group.add(standIns);

	// Someone doing the rounds, and a forklift that never stops.
	const walker = buildWorker(m, m.hivis, m.yellow);
	group.add(walker.group);
	const lift = new Kit();
	lift.box(m.hivis, [1.7, 0.75, 1.1], [0, 0.75, 0]);
	lift.box(m.steelDark, [0.5, 0.5, 1], [-0.75, 1.3, 0]);
	for (const dx of [-0.45, 0.6]) for (const dz of [-0.48, 0.48]) lift.beam(m.steelDark, [dx, 1, dz], [dx, 2.5, dz], 0.08);
	lift.box(m.steelDark, [1.3, 0.1, 1.15], [0.08, 2.55, 0]);
	for (const dz of [-0.35, 0.35]) {
		lift.beam(m.steelDark, [1, 0.25, dz], [1, 2.7, dz], 0.12);
		lift.box(m.steelDark, [1.1, 0.07, 0.16], [1.55, 0.6, dz]);
	}
	lift.box(m.wood, [0.95, 0.75, 1.1], [1.6, 1.02, 0]);
	for (const dx of [-0.55, 0.6]) for (const dz of [-0.55, 0.55]) lift.cyl(m.asphalt, 0.32, 0.32, 0.22, [dx, 0.34, dz], 12, [Math.PI / 2, 0, 0]);
	const forklift = lift.build();
	const driver = buildWorker(m, m.teal, m.yellow);
	driver.group.position.set(-0.05, 0.55, 0);
	driver.group.rotation.y = Math.PI / 2;
	driver.pose(0, 0, 0.8);
	forklift.add(driver.group);
	group.add(forklift);

	// The debugging duck lives on a barrel by the control room.
	const duck = new Kit()
		.add(m.gold, new THREE.SphereGeometry(0.15, 12, 9), new THREE.Matrix4().makeScale(1, 0.8, 1.2).setPosition(0, 0.12, 0))
		.put(m.gold, new THREE.SphereGeometry(0.1, 12, 9), [0, 0.29, 0.09])
		.put(m.hivis, new THREE.ConeGeometry(0.045, 0.1, 6), [0, 0.28, 0.21], [Math.PI / 2, 0, 0])
		.box(m.steelDark, [0.025, 0.025, 0.02], [-0.05, 0.32, 0.17])
		.box(m.steelDark, [0.025, 0.025, 0.02], [0.05, 0.32, 0.17])
		.build();
	const duckAt: V3 = [DUCK[0], LEVELS[2] + 0.93, DUCK[1]];
	duck.scale.setScalar(1.5);
	duck.position.set(...duckAt);
	group.add(duck);

	// Permonik, the mine spirit from miners' stories, with his lantern.
	const permon = new Kit()
		.cyl(m.rustDark, 0.16, 0.3, 0.56, [0, 0.36, 0], 10)
		.put(m.skin, new THREE.SphereGeometry(0.17, 12, 9), [0, 0.76, 0.02])
		.put(m.paper, new THREE.ConeGeometry(0.16, 0.42, 8), [0, 0.56, 0.12], [Math.PI - 0.15, 0, 0])
		.put(m.rust, new THREE.ConeGeometry(0.2, 0.46, 10), [0, 1.06, -0.03], [-0.18, 0, 0])
		.put(m.skin, new THREE.SphereGeometry(0.045, 8, 6), [0, 0.75, 0.2])
		.beam(m.rustDark, [0.18, 0.56, 0.02], [0.42, 0.5, 0.16], 0.1)
		.beam(m.steelDark, [0.42, 0.52, 0.16], [0.42, 0.42, 0.16], 0.03)
		.box(m.molten, [0.11, 0.15, 0.11], [0.42, 0.34, 0.16])
		.box(m.steelDark, [0.15, 0.04, 0.15], [0.42, 0.43, 0.16])
		.build();
	const permonAt: V3 = [HEADFRAME_X + 0.9, 0.4, 2.9];
	permon.scale.setScalar(1.25);
	permon.position.set(...permonAt);
	group.add(permon);

	const cat = buildCat(m);
	const standing = new Smooth(0, 0.16);
	let rested = 9;
	group.add(cat.group);
	const hearts = Array.from({ length: 5 }, (_, i) => {
		const heart = new Kit()
			.put(m.heart, new THREE.SphereGeometry(0.11, 8, 6), [-0.075, 0.06, 0])
			.put(m.heart, new THREE.SphereGeometry(0.11, 8, 6), [0.075, 0.06, 0])
			.put(m.heart, new THREE.ConeGeometry(0.165, 0.26, 8), [0, -0.09, 0], [Math.PI, 0, 0])
			.build(false);
		heart.visible = false;
		heart.userData.side = Math.sin(i * 2.4) * 0.6;
		group.add(heart);
		return heart;
	});

	// Steam for the whistle.
	const steam = Array.from({ length: 7 }, () => {
		const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 2), m.smoke);
		puff.visible = false;
		train.add(puff);
		return puff;
	});

	const ufo = new Kit()
		.add(m.concrete, new THREE.SphereGeometry(2.6, 24, 12), new THREE.Matrix4().makeScale(1, 0.24, 1))
		.put(m.screen, new THREE.SphereGeometry(1.15, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), [0, 0.45, 0])
		.build(false);
	const beads = new Kit();
	for (let i = 0; i < 10; i++) beads.put(i % 2 ? m.signalGreen : m.signal, new THREE.SphereGeometry(0.2, 8, 6), [Math.cos((i / 10) * 6.283) * 2.3, -0.16, Math.sin((i / 10) * 6.283) * 2.3]);
	const ring = beads.build(false);
	ufo.add(ring);
	// Its light, which is all there is to see while it is still far away.
	const halo = document.createElement("canvas");
	halo.width = halo.height = 64;
	const brush = halo.getContext("2d");
	if (brush) {
		const light = brush.createRadialGradient(32, 32, 0, 32, 32, 32);
		light.addColorStop(0, "rgba(255,255,255,1)");
		light.addColorStop(0.16, "rgba(150,255,214,0.5)");
		light.addColorStop(0.45, "rgba(110,255,200,0.12)");
		light.addColorStop(1, "rgba(90,255,190,0)");
		brush.fillStyle = light;
		brush.fillRect(0, 0, 64, 64);
	}
	const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(halo), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
	ufo.add(glow);
	group.add(ufo);
	// Four corners that close in on them.
	const frame = document.createElement("canvas");
	frame.width = frame.height = 256;
	const pen = frame.getContext("2d");
	if (pen) {
		Object.assign(pen, { strokeStyle: "#ffc21f", lineWidth: 12, lineCap: "round", lineJoin: "round" });
		for (const [x, y] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
			pen.setTransform(x, 0, 0, y, 128, 128);
			pen.beginPath();
			pen.moveTo(-116, -62);
			pen.lineTo(-116, -116);
			pen.lineTo(-62, -116);
			pen.stroke();
		}
	}
	const aim = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(frame), depthTest: false, depthWrite: false, transparent: true, fog: false }));
	aim.visible = false;
	group.add(aim);
	group.add(kit.build());

	// State
	const calm = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0.0001 : 1;
	const walk = new Smooth(0, 0.42 * calm);
	const turn = new Smooth(0, 0.16 * calm);
	const height = new Smooth(LEVELS[3], 0.55 * calm);
	const since: Record<Egg, number> = { cat: 99, duck: 99, permon: 99, whistle: 99, ufo: 99 };
	let goal = LEVELS[3];
	/** The visitors: how long until they come, since they set out, and since they turned to leave. */
	const ufoTrip = { wait: 1.5, flown: 0, left: -1, here: false };
	const moveUfo = (elapsed: number, dt: number, dark: boolean) => {
		const trip = ufoTrip;
		if (!trip.here) {
			trip.wait = dark && since.ufo > 9 ? trip.wait - dt : Math.max(trip.wait, 0.6);
			if (trip.wait <= 0) Object.assign(trip, { flown: calm < 1 ? ARRIVAL + 9 : 0, left: -1, here: true });
		} else {
			trip.flown += calm < 1 ? 0 : dt;
			// They leave at dawn, and in a hurry when spotted.
			if (trip.left < 0 && (!dark || (since.ufo < 9 && since.ufo > GREETING))) trip.left = 0;
			if (trip.left >= 0) trip.left += dt;
			if (trip.left > (calm < 1 ? 0 : DEPARTURE)) Object.assign(trip, { wait: 0.6, here: false });
		}
		ufo.visible = trip.here;
		if (!trip.here) return;

		// One dart after another, with a dead stop in between.
		const leg = Math.min(UFO_ROUTE.length - 2, Math.floor(trip.flown / (DART + PAUSE)));
		const p = Math.min(1, trip.flown / DART - (leg * (DART + PAUSE)) / DART);
		const eased = p * p * p * (p * (p * 6 - 15) + 10);
		const gone = Math.min(1, Math.max(0, trip.left / DEPARTURE));
		const away = gone ** 3;
		const [x, y, z, size] = UFO_ROUTE[leg].map((from, i) => {
			const at = from + (UFO_ROUTE[leg + 1][i] - from) * eased;
			// It shrinks faster than it moves, so it shoots into the distance.
			return at + (UFO_AWAY[i] - at) * (i === 3 ? gone ** 0.8 : away);
		});
		// It leans into each dart, leans back to brake, and rocks for a moment once it has arrived.
		const lean = -Math.sign(UFO_ROUTE[leg + 1][0] - UFO_ROUTE[leg][0]) * Math.sin(p * Math.PI * 2) * 0.6 + Math.min(1, away * 8) * 0.45;
		const settled = Math.max(0, trip.flown - ARRIVAL);
		const rock = Math.sin(settled * 6.5) * Math.exp(-settled * 2.2);
		const drift = Math.min(1, settled / 3);
		const sway = 1 - away;
		ufo.position.set(x + Math.sin(settled * 0.21) * 6 * sway, y + (Math.sin(settled * 0.9) * 0.8 * drift - rock * 1.1) * sway, z);
		ufo.rotation.set(Math.sin(elapsed * 0.6) * 0.09, 0, lean + rock * 0.22 + (0.12 + Math.sin(elapsed * 0.47) * 0.1) * drift);
		// Waved at, they wave back with the whole ship.
		if (calm === 1 && since.ufo < GREETING) ufo.rotation.z += Math.sin(since.ufo * 10) * 0.42 * Math.sin((since.ufo / GREETING) * Math.PI);
		ring.rotation.y = elapsed * 1.4 + trip.flown * 2;
		// The further away, the stronger the light. It is drawn out while the UFO darts.
		const far = 1 - size;
		const speed = Math.max(settled > 0 ? 0 : (p * (1 - p) * 4) ** 2, Math.min(1, away * 4));
		ufo.scale.setScalar(size);
		glow.material.opacity = Math.min(1, far * 1.3 + speed * 0.4);
		glow.visible = glow.material.opacity > 0.01;
		const width = (1.6 + size * 7) / size;
		glow.scale.set(width * (1 + speed * 1.8), width * (1 - speed * 0.45), 1);
	};

	return {
		group,
		/** Objects to click on, with the size of their hit area. */
		eggs: [
			{ egg: "cat", parent: cat.group, size: [1, 1.2, 1], at: [0, 0.5, 0] },
			{ egg: "duck", parent: duck, size: [0.7, 0.7, 0.7], at: [0, 0.2, 0] },
			{ egg: "permon", parent: permon, size: [1.1, 1.5, 0.9], at: [0.1, 0.7, 0] },
			{ egg: "whistle", parent: train, size: [5.4, 3.6, 2.6], at: [6.4, 2.2, 0] },
			{ egg: "ufo", parent: ufo, size: [6, 3, 6], at: [0, 0.2, 0] },
		] as { egg: Egg; parent: THREE.Object3D; size: V3; at: V3 }[],
		react(egg: Egg) {
			since[egg] = 0;
		},
		/** Someone was greeted: they turn to the visitor and wave back. */
		greet(index: number) {
			Object.assign(greeted, { index, since: 0 });
		},
		/** Moves everyone and returns the height of the lift. */
		update(elapsed: number, dt: number, stop: Stop, night: number, visitor: Visitor | null) {
			for (const egg of EGGS) since[egg] += dt;

			// The lift waits until Daniel is inside, then he walks to the next desk.
			const level = stop?.section === "experience" ? LEVELS[stop.index] : null;
			if (walk.value < 0.05) goal = level ?? LEVELS[3] + (LEVELS[0] - LEVELS[3]) * (0.5 - 0.5 * Math.cos(elapsed * 0.22));
			const y = height.to(goal, dt);
			const arrived = level !== null && Math.abs(y - level) < 0.1;
			const before = walk.value;
			const w = walk.to(arrived ? 1 : 0, dt);
			const pace = dt > 0 ? Math.min(1, Math.abs(w - before) / dt / 0.5) : 0;
			const facing = arrived ? (w > 0.93 ? DESK_TURN - Math.PI : -Math.PI / 2 - 0.2) : w > 0.05 ? Math.PI / 2 : 0;
			me.group.position.set(LIFT[0] + (SPOT[0] - LIFT[0]) * w, y + 0.13, LIFT[1] + (SPOT[1] - LIFT[1]) * Math.min(1, w * 1.6));
			me.group.rotation.y = turn.to(facing, dt);
			const sit = THREE.MathUtils.smoothstep(w, 0.93, 1);
			me.pose(elapsed, pace, arrived && w > 0.93 ? 1 : 0, sit);
			me.group.visible = !visitor;
			selves.forEach((self, i) => {
				self.group.visible = visitor !== null && Math.abs(visitor.y - LEVELS[i]) < 7;
				// Asked something, Daniel puts the work down and turns around.
				const asked = visitor?.talking === i;
				const facing = asked ? Math.atan2(visitor.x - SPOT[0], visitor.z - SPOT[1]) : DESK_TURN - Math.PI;
				const turn = THREE.MathUtils.euclideanModulo(facing - self.group.rotation.y + Math.PI, Math.PI * 2) - Math.PI;
				self.group.rotation.y += turn * (1 - Math.exp(-dt * 6));
				self.group.position.y = LEVELS[i] + 0.13;
				self.pose(elapsed + i, 0, asked ? 0.12 : 1, 1);
				chairs[i].group.rotation.y = visitor ? self.group.rotation.y : DESK_TURN - Math.PI;
				chairs[i].pack.visible = visitor !== null || (sit > 0.5 && Math.abs(y - LEVELS[i]) < 0.5);
			});

			decor.update(elapsed, night);
			drinks.update(elapsed);
			crew.forEach((worker, i) => {
				const base = LEVELS[[2, 2, 3, 3][i]] + 0.13;
				worker.group.position.y = base;
				worker.pose(elapsed * 0.6 + i * 1.7, 0, 0.35 + 0.35 * Math.sin(elapsed * 0.7 + i * 2));
			});
			greeted.since += dt;
			standIns.visible = visitor === null;
			talkers.forEach((worker, i) => {
				worker.group.visible = visitor !== null;
				if (!visitor) return;
				const [x, z, turn] = TALKERS[i];
				const busy = greeted.index === i && greeted.since < 5;
				const facing = busy ? Math.atan2(visitor.x - x, visitor.z - z) : turn;
				worker.group.rotation.y += (THREE.MathUtils.euclideanModulo(facing - worker.group.rotation.y + Math.PI, Math.PI * 2) - Math.PI) * (1 - Math.exp(-dt * 7));
				worker.group.position.y = 0.1;
				worker.pose(elapsed + i * 2, 0, 0.06 + 0.04 * Math.sin(elapsed * 0.8 + i * 2));
				const t = greeted.since;
				worker.wave(calm === 1 ? t : 0, busy ? THREE.MathUtils.smoothstep(t, 0.25, 0.6) * (1 - THREE.MathUtils.smoothstep(t, 2.1, 2.5)) : 0);
			});
			const round = (elapsed * 0.045) % 2;
			const out = round < 1;
			walker.group.position.set(9 + 10 * (out ? round : 2 - round), 0.1, 9.7);
			walker.group.rotation.y = out ? Math.PI / 2 : -Math.PI / 2;
			walker.pose(elapsed, dt > 0 ? 0.75 : 0, 0);
			const trip = Math.sin(elapsed * 0.28);
			forklift.position.set(-9 + trip * 3.6, 0.08, 6.9);
			forklift.rotation.y = 0;

			// The cat is always somewhere near whatever you are looking at.
			const i = stop?.index ?? 0;
			if (visitor) cat.group.position.set(visitor.cat.x, visitor.cat.y, visitor.cat.z);
			else if (!stop) cat.group.position.set(train.position.x + 4.9, 4.07, TRACK_Z);
			else if (stop.section === "experience") cat.group.position.set(-3.55, LEVELS[i] + 0.13, 3.75);
			else if (stop.section === "projects") cat.group.position.set(TRAIN_X + WAGON_X[i] - 3, 1.15, TRACK_Z + 0.35);
			else if (stop.section === "skills") cat.group.position.set(STOVE_X[i] + (i === 3 ? -1.9 : 1.9), 11.48, 2.2);
			else cat.group.position.set(HEADFRAME_X + 2.4, 0.4, 2.5);
			const hop = since.cat < 0.7 ? Math.sin((since.cat / 0.7) * Math.PI) : 0;
			cat.group.position.y += hop * (visitor ? 0.12 : 0.8);
			cat.group.rotation.y = (visitor?.cat.turn ?? 0.2) + (since.cat < 0.7 && !visitor ? since.cat * 8.98 : 0);
			// She sits down again once she has been still for a moment, or right away to be petted.
			rested = visitor && visitor.cat.pace > 0.3 ? 0 : rested + dt;
			const up = standing.to(visitor && rested < 1.2 && since.cat > 1.3 ? 1 : 0, dt);
			cat.pose(elapsed, up, visitor?.cat.stride ?? 0, (visitor?.cat.reach ?? 0) * up);
			hearts.forEach((heart, h) => {
				const t = since.cat - h * 0.16;
				heart.visible = t > 0 && t < 1.7;
				// Seen from the visitor's own eyes they are an arm's length away, so they stay small.
				const close = visitor ? 0.32 : 1;
				heart.position.copy(cat.group.position).add(new THREE.Vector3(heart.userData.side * (0.6 + t) * (visitor ? 0.7 : 1), 1.3 + t * (visitor ? 0.45 : 1.1), visitor ? 0 : 0.3));
				heart.scale.setScalar(Math.max(0.01, 1.5 * close * Math.min(1, t * 5) * (1 - t / 1.7)));
			});

			const quack = Math.max(0, 1 - since.duck);
			duck.position.y = duckAt[1] + Math.abs(Math.sin(since.duck * 12)) * 0.25 * quack;
			duck.rotation.y = 0.75 + Math.sin(since.duck * 20) * 0.5 * quack;
			const knock = Math.max(0, 1 - since.permon / 1.4);
			permon.position.y = permonAt[1] + Math.abs(Math.sin(since.permon * 9)) * 0.45 * knock;
			permon.rotation.y = 0.05 - 0.4 + knock * since.permon * 9;

			steam.forEach((puff, p) => {
				const t = since.whistle - p * 0.09;
				puff.visible = t > 0 && t < 1.5;
				puff.position.set(8 - t * 1.6, 3.7 + t * 3.2, Math.sin(p * 2) * t * 0.5);
				puff.scale.setScalar(Math.max(0.01, (0.4 + t * 1.5) * (1 - (t / 1.5) ** 3)));
			});

			moveUfo(elapsed, dt, night > 0.6);
			aim.visible = ufo.visible && visitor !== null && since.ufo < GREETING + 0.7;
			if (aim.visible) {
				const locked = calm === 1 ? THREE.MathUtils.smoothstep(since.ufo, 0.1, 0.55) : 1;
				aim.position.copy(ufo.position);
				aim.scale.setScalar((20 - 11.5 * locked) * Math.max(0.12, ufo.scale.x));
				aim.material.rotation = (1 - locked) * 0.9;
				aim.material.opacity = Math.min(1, since.ufo * 5) * (1 - THREE.MathUtils.smoothstep(since.ufo, GREETING + 0.3, GREETING + 0.7));
			}
			return y;
		},
		ufo,
		/** Whether the visitors have arrived and can be waved at. */
		ufoHovers: () => ufoTrip.here && ufoTrip.left < 0 && ufoTrip.flown > ARRIVAL && since.ufo > 9,
	};
}
