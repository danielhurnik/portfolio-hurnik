import * as THREE from "three";
import { createHands } from "./hands";
import { type Kit, type Materials, Smooth, type V3 } from "./kit";
import { type Egg, SPOT } from "./life";
import { FURNITURE } from "./decor";
import { PANEL } from "./floors";
import { BOX, HEADFRAME_X, LADLE_Z, LAMPS, LANDING, LEVELS, STOVE_X, TRACK_Z, TRAIN_X, trolleyAt, WAGON_X } from "./models";
import { POST_COLLIDERS } from "./signposts";
import type { Section, Stop } from "./world";

/** Something the visitor can do where they stand. */
export type Action =
	| { kind: "stop"; section: Section; index: number }
	| { kind: "egg"; egg: Egg }
	| { kind: "talk"; index: number }
	| { kind: "lift"; floor: number; aimed?: number | null }
	| { kind: "trolley"; up: boolean }
	| { kind: "cv" };

/** Lift stops: 0 to 3 are the platforms, 4 is the ground. */
export const GROUND = 4;
const floorHeight = (floor: number) => (floor === GROUND ? 0.72 : LEVELS[floor]);

const RADIUS = 0.36;
const EYES = 1.78;
const SPAWN = { x: 21.8, z: 17.4 };
const CAT_HOME = { x: 19.4, z: 16.4 };
const LIFT = { x: 5.3, z: 2.6 };
const CAGE = [4.62, 5.98, 2.12, 3.18] as const;
/** Far enough from the back wall of the cabin to see all of its buttons. */
const CAGE_BACK = 2.85;
export const KIOSK: [number, number] = [32.6, 17.6];
export const PHONE: [number, number] = [-18.4, 5.5];
export const DUCK: [number, number] = [2.9, 5.25];
/** Where the receiver hangs, and where its cord comes out. */
const HOOK: V3 = [PHONE[0] - 0.12, 1.5, PHONE[1] - 0.2];
const CORD: V3 = [PHONE[0] + 0.12, 1.2, PHONE[1] - 0.26];
/** The top sheet on the counter of the gatehouse. */
const PAPERS: V3 = [KIOSK[0] + 0.24, 1.24, KIOSK[1] + 1.3];
/** People who have something to say. */
export const TALKERS: [number, number, number][] = [[23.3, 19.6, -0.3], [-1.7, 7.1, 0.6], [16.8, 5.2, 0.2], [-25.6, 5.6, 0.3]];

type Box = [x0: number, x1: number, z0: number, z1: number];
type Round = [x: number, z: number, radius: number];

const trainEnds = [TRAIN_X + WAGON_X[WAGON_X.length - 1] - 2.7, TRAIN_X + 9.3];
/** What can't be walked through on the ground. */
const LANDING_FOOT = LANDING.front + LANDING.tread * LANDING.steps;
const BOXES: Box[] = [
	[0.15, 1.85, 2.2, 5.2], [-8.6, -6.1, 3.3, 5.1], [31.4, 36.8, 5, 6.4],
	[-15.4, -12.7, 0.9, 3.1], [7.6, 24, -1.9, 2.5], [-36.2, -29.8, -3.2, 3.2],
	[-21.2, -18.8, -1.2, 1.2], [-29.3, -27.4, -2.9, -2.1], [-29.3, -27.4, 2.1, 2.9],
	[20.1, 36.9, -19, -10], [-36.9, -20.1, -19, -10],
	[-30.4, -26.7, 6.3, 8.1], [19.7, 21.3, 6.1, 7.5], [27.1, 29.3, -2.6, 4.1],
	[-36.4, -34.4, 5, 7.1], [trainEnds[0], trainEnds[1], 11.2, 13.8],
	[KIOSK[0] - 1.6, KIOSK[0] + 1.6, KIOSK[1] - 1.3, KIOSK[1] + 1.1],
	[PHONE[0] - 0.6, PHONE[0] + 0.6, PHONE[1] - 0.6, PHONE[1] + 0.6],
	// The handrails of the lift.
	[LANDING.right - 0.1, LANDING.right, LANDING.edge, LANDING_FOOT], [LANDING.left, LANDING.left + 0.1, LANDING.front, LANDING_FOOT],
	[-9.1, -6.9, 19.5, 20.3], [4.9, 7.1, 19.5, 20.3],
];
const ROUNDS: Round[] = [
	[0, 0, 3.55], [1, LADLE_Z, 1.35], [-3.5, 3.5, 0.25], [3.5, 3.5, 0.25], [-3.5, -3.5, 0.25], [3.5, -3.5, 0.25],
	[-7.2, -6, 2.1], [-9, 0.4, 0.25], [-9, 2, 0.25], [15.8, -7, 1.7], [-12.5, -14, 5.7],
	[-22.3, 2.3, 0.35], [-17.7, 2.3, 0.35], [-22.3, -2.3, 0.35], [-17.7, -2.3, 0.35],
	[3, -16, 1.6], [10, -16.5, 1.6], [17.4, -16, 1.6], [-4, -17, 1.6], [0.5, -10.4, 2.6],
	[HEADFRAME_X + 0.9, 3.1, 0.3], [24, TRACK_Z + 3.1, 0.15], [30, TRACK_Z - 3.1, 0.15], [CAT_HOME.x, CAT_HOME.z, 0.01],
	...LAMPS.x.map((x): Round => [x, LAMPS.z, 0.12]),
	...TALKERS.map(([x, z]): Round => [x, z, 0.32]),
	...POST_COLLIDERS,
	[-24.5, 6, 0.32], [2.9, 6.8, 0.32], [24.9, 5, 0.32],
];
/** Low steps the visitor walks up onto, with their height. */
const STEPS: [...Box, number][] = [
	[-5.25, LANDING.left, -5.25, 5.25, 0.7], [LANDING.left, 5.25, -5.25, LANDING.back, 0.7],
	[LANDING.left, LANDING.right, LANDING.back, LANDING.front, LANDING.height],
	...Array.from({ length: LANDING.steps }, (_, i): [...Box, number] => {
		const z = LANDING.front + LANDING.tread * i;
		return [LANDING.left, LANDING.right, z, z + LANDING.tread, LANDING.height * (1 - (i + 1) / (LANDING.steps + 1))];
	}),
	[7, 24.6, -2.7, 2.7, 0.6], [HEADFRAME_X - 3.2, HEADFRAME_X + 3.2, -3.2, 3.2, 0.4],
	[24.5, 29.5, 10.2, 14.8, 0.38], [BOX.left, BOX.right, 10.4, 14.6, 0.18],
];

const inBox = (x: number, z: number, [x0, x1, z0, z1]: readonly [number, number, number, number, number?], pad = 0) => x > x0 - pad && x < x1 + pad && z > z0 - pad && z < z1 + pad;

function pushOut(p: { x: number; z: number }, boxes: Box[], rounds: Round[]) {
	for (const [x0, x1, z0, z1] of boxes) {
		if (!inBox(p.x, p.z, [x0, x1, z0, z1], RADIUS)) continue;
		const exits = [p.x - x0 + RADIUS, x1 + RADIUS - p.x, p.z - z0 + RADIUS, z1 + RADIUS - p.z];
		const nearest = exits.indexOf(Math.min(...exits));
		if (nearest === 0) p.x = x0 - RADIUS;
		else if (nearest === 1) p.x = x1 + RADIUS;
		else if (nearest === 2) p.z = z0 - RADIUS;
		else p.z = z1 + RADIUS;
	}
	for (const [x, z, r] of rounds) {
		const dx = p.x - x;
		const dz = p.z - z;
		const d = Math.hypot(dx, dz);
		if (d >= r + RADIUS || d === 0) continue;
		p.x = x + (dx / d) * (r + RADIUS);
		p.z = z + (dz / d) * (r + RADIUS);
	}
}

/** Things that only make sense when someone walks up to them. */
export function buildVisitorProps(m: Materials, kit: Kit) {
	// Gatehouse where the CV is handed out.
	const [kx, kz] = KIOSK;
	kit.place(kx, 0, kz, -0.25);
	kit.box(m.brick, [3, 2.6, 2.2], [0, 1.3, -0.1]);
	kit.box(m.steelDark, [1.9, 1.05, 0.1], [0, 1.65, 1.02]);
	kit.box(m.lamp, [1.7, 0.9, 0.06], [0, 1.65, 1.08]);
	kit.box(m.wood, [2.3, 0.1, 0.5], [0, 1.05, 1.2]);
	for (let i = 0; i < 5; i++) kit.box(m.paper, [0.44, 0.02, 0.58], [0.55, 1.11 + i * 0.024, 1.2], [0, i * 0.09, 0]);
	kit.box(m.roof, [3.5, 0.22, 2.9], [0, 2.7, 0.05]);
	kit.box(m.paper, [1.15, 1.5, 0.12], [0, 3.6, 0.2]);
	kit.box(m.teal, [0.36, 0.4, 0.03], [-0.28, 3.98, 0.28]);
	for (let i = 0; i < 6; i++) kit.box(m.steelDark, [i < 2 ? 0.42 : 0.85, 0.055, 0.03], [i < 2 ? 0.22 : 0, 4.08 - i * 0.15 - (i > 1 ? 0.08 : 0), 0.28]);

	// Telephone box: the contact details.
	kit.place(PHONE[0], 0, PHONE[1]);
	kit.box(m.signalRed, [1.15, 0.24, 1.15], [0, 0.12, 0]);
	kit.box(m.signalRed, [1.2, 0.34, 1.2], [0, 2.62, 0]);
	kit.box(m.signalRed, [0.9, 0.16, 0.9], [0, 2.86, 0]);
	for (const x of [-0.5, 0.5]) for (const z of [-0.5, 0.5]) kit.box(m.signalRed, [0.12, 2.4, 0.12], [x, 1.3, z]);
	for (const [w, d, x, z] of [[0.9, 0.04, 0, -0.5], [0.04, 0.9, -0.5, 0], [0.04, 0.9, 0.5, 0]]) kit.box(m.lamp, [w, 2, d], [x, 1.4, z]);
	kit.box(m.steelDark, [0.4, 0.6, 0.2], [0, 1.45, -0.36]);
	for (const y of [1.42, 1.58]) kit.box(m.coal, [0.09, 0.03, 0.05], [-0.12, y, -0.24]);
	for (let i = 0; i < 12; i++) kit.box(m.paper, [0.035, 0.035, 0.012], [0.03 + (i % 3) * 0.05, 1.62 - Math.floor(i / 3) * 0.05, -0.255]);

	// The barrel the duck sits on.
	kit.place(DUCK[0], LEVELS[2] + 0.13, DUCK[1]);
	kit.cyl(m.teal, 0.3, 0.3, 0.8, [0, 0.4, 0], 14);
	kit.cyl(m.steelDark, 0.32, 0.32, 0.05, [0, 0.55, 0], 14);

	// Benches in the meadow.
	for (const x of [-8, 6]) {
		kit.place(x, 0, 19.9);
		kit.box(m.wood, [2, 0.1, 0.55], [0, 0.55, 0]);
		kit.box(m.wood, [2, 0.45, 0.08], [0, 0.95, 0.3], [0.15, 0, 0]);
		for (const dx of [-0.8, 0.8]) kit.box(m.steelDark, [0.1, 0.55, 0.5], [dx, 0.27, 0]);
	}
	kit.place(0, 0, 0);
}

/** The visitor, seen through their own eyes: walks, jumps, rides the lift and the ore trolley, and befriends the cat. */
export function createPlayer(m: Materials, calm: boolean) {
	const marker = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.34, 4).rotateX(Math.PI), m.markerGlow);
	marker.visible = false;
	const hands = createHands(m, { cradle: HOOK, socket: CORD });
	const { poses } = hands;

	type Area = "ground" | "lift" | "trolley" | number;
	const at = { x: SPAWN.x, z: SPAWN.z };
	let area: Area = "ground";
	let y = 0.1;
	let vy = 0;
	let airborne = false;
	let speed = { x: 0, z: 0 };
	/** Where the eyes point: turned from the back wall, and up. */
	const look = { yaw: 0.95, pitch: 0 };
	/** Something worth turning the head to. Looking around by hand cancels it. */
	let gaze: { yaw: number; pitch: number } | null = null;
	let clock = 0;
	let stride = 0;
	let bounce = 0;
	let input = { x: 0, y: 0, run: false, turn: 0 };
	let errand: { x: number; z: number } | null = null;
	/** A few steps to something within reach, around whatever is in the way. */
	let approach: { via: { x: number; z: number }[]; left: number; then: () => void } | null = null;
	/** The receiver is off the hook, or about to be. */
	let calling = false;
	/** A CV is in the hand until it has been read. */
	let reading = false;
	/** The floor whose button is about to be pressed. */
	let pressing: number | null = null;
	/** Someone far away the eyes stay on, for this long. */
	let lock: { on: () => THREE.Vector3; left: number; firm: number } | null = null;
	let petting = 0;
	let action: { act: Action; at: V3 } | null = null;

	let liftFloor = GROUND;
	/** In the lift the head turns by itself: to the buttons when stepping in, and to the way out after choosing. */
	let nod: { to: "buttons" | "exit"; left: number } | null = null;
	const lift = new Smooth(floorHeight(GROUND), 0.55);
	let ride = 0;
	let rideDirection = 0;
	let hop: { t: number; from: V3; to: V3; area: Area } | null = null;

	const cat = { x: CAT_HOME.x, y: 0.1, z: CAT_HOME.z, turn: 0.2, pace: 0, stride: 0, reach: 0, following: false };

	/** The trolley stops beside the top platform. */
	const rideAt = (k: number) => trolleyAt(0.922 * THREE.MathUtils.smoothstep(k, 0, 1));
	const liftReady = (floor: number) => liftFloor === floor && Math.abs(lift.value - floorHeight(floor)) < 0.06;
	const groundHeight = (x: number, z: number) => STEPS.reduce((h, step) => (inBox(x, z, step) ? Math.max(h, step[4]) : h), 0.08);
	const colleagues: Record<number, Round[]> = {
		0: [[-1.9, 3.2, 0.3]], 1: [], 2: [[-2.75, 3.5, 0.3], [-1.85, 3.7, 0.3], [DUCK[0], DUCK[1], 0.3]], 3: [[-1.2, 3.05, 0.3], [3.3, 4.7, 0.3]],
	};
	const leap = (to: V3, next: Area) => {
		hop = { t: 0, from: [at.x, y, at.z], to, area: next };
		speed = { x: 0, z: 0 };
	};
	const lookAt = (x: number, height: number, z: number, from = at, eyes = y + EYES) => {
		const [dx, dz] = [x - from.x, z - from.z];
		gaze = { yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(height - eyes, Math.hypot(dx, dz)) };
	};
	/** Eyes back to the horizon. */
	const level = () => {
		gaze = { yaw: look.yaw, pitch: 0 };
	};
	/** Where to stand for each stop, and what to look at. */
	const placeFor = ({ section, index: i }: NonNullable<Stop>): { area: Area; x: number; z: number; at: V3 } => {
		if (section === "experience") return { area: i, x: 1.15, z: 5.6, at: [0.35, LEVELS[i] + 1.5, 3.4] };
		const x = section === "projects" ? TRAIN_X + WAGON_X[i] : section === "skills" ? STOVE_X[i] : PHONE[0];
		// Whichever side of the train you are on is the right one.
		if (section === "projects") return { area: "ground", x, z: area !== "ground" || at.z > TRACK_Z ? 17.6 : i === 1 ? 10 : 7.4, at: [x, 2.6, TRACK_Z] };
		if (section === "skills") return { area: "ground", x, z: 8.5, at: [x, 6.4, 0] };
		return { area: "ground", x, z: PHONE[1] + 1.6, at: [x, 1.6, PHONE[1]] };
	};
	/** Walks up to the front of a small building and then does something there. */
	const stepUp = (to: { x: number; z: number }, halfWidth: number, then: () => void) => {
		const aside = to.x + (at.x < to.x ? -1 : 1) * (halfWidth + 0.55);
		const via = at.z > to.z - 0.35 ? [] : [{ x: aside, z: to.z }];
		if (at.z < to.z - 1.4 && Math.abs(at.x - to.x) < halfWidth + 0.4) via.unshift({ x: aside, z: at.z });
		via.push(to);
		errand = via.shift()!;
		approach = { via, left: 3, then };
	};
	const hook = new THREE.Vector3(...HOOK);
	/** Takes the receiver off the hook and holds it until the call is over. */
	const pickUp = (then?: () => void) => {
		calling = true;
		let near = false;
		hands.play(
			"left",
			{ pose: () => poses.hook(true), time: 0.4, lean: hook },
			{ pose: () => poses.hook(false), time: 0.12, lean: hook },
			{ pose: poses.listen, time: 0.42, carry: "receiver", done: then },
			{ pose: poses.listen, time: 0.01, carry: "receiver", until: () => !calling, done: () => {
				near = Math.hypot(at.x - HOOK[0], at.z - HOOK[2]) < 2.4 && Math.hypot(input.x, input.y) === 0;
			} },
			{ pose: () => (near ? poses.hook(false) : poses.rest()), time: 0.42, get carry() {
				return near ? ("receiver" as const) : undefined;
			}, get lean() {
				return near ? hook : undefined;
			} },
			{ pose: poses.rest, time: 0.3 },
		);
	};
	/** Forgets whatever the hand and the eyes were about to do. */
	const settle = () => {
		approach = null;
		calling = false;
		reading = false;
		pressing = null;
		lock = null;
		hands.drop();
	};

	const board = () => {
		area = "lift";
		nod = { to: "buttons", left: 0.9 };
	};

	const move = (dt: number, azimuth: number) => {
		let wishX = 0;
		let wishZ = 0;
		let pace = input.run ? 8.2 : 4.7;
		if (errand) {
			const dx = errand.x - at.x;
			const dz = errand.z - at.z;
			const d = Math.hypot(dx, dz);
			if (d > 0.15) {
				[wishX, wishZ] = [dx / d, dz / d];
				pace = Math.min(5, d * 5);
			}
		} else {
			const length = Math.max(1, Math.hypot(input.x, input.y));
			const [ix, iy] = [input.x / length, input.y / length];
			wishX = Math.cos(azimuth) * ix - Math.sin(azimuth) * iy;
			wishZ = -Math.sin(azimuth) * ix - Math.cos(azimuth) * iy;
		}
		if (typeof area === "number" || area === "lift") pace = Math.min(pace, 4);
		const grip = 1 - Math.exp(-dt * 13);
		speed.x += (wishX * pace - speed.x) * grip;
		speed.z += (wishZ * pace - speed.z) * grip;
		const next = { x: at.x + speed.x * dt, z: at.z + speed.z * dt };

		if (area === "ground") {
			next.x = THREE.MathUtils.clamp(next.x, BOX.left + 0.8, BOX.right - 0.8);
			next.z = THREE.MathUtils.clamp(next.z, BOX.back + 0.8, BOX.front - 0.8);
			const shaft: Box[] = liftReady(GROUND) ? [] : [[4.6, 6, 2, 3.2]];
			for (let pass = 0; pass < 2; pass++) pushOut(next, [...BOXES, ...shaft], ROUNDS);
			Object.assign(at, next);
			if (liftReady(GROUND) && inBox(at.x, at.z, CAGE)) board();
		} else {
			const floor = area === "lift" ? liftFloor : (area as number);
			const docked = liftReady(floor);
			const free = (x: number, z: number) => {
				if (area === "lift" && (!docked || floor === GROUND)) return inBox(x, z, CAGE) || (docked && x > 4.4);
				return (
					inBox(x, z, [-4.02, 4.02, 2.75, 5.7]) ||
					(floor === 0 && inBox(x, z, [-4.02, -2.75, -0.4, 2.8])) ||
					(docked && inBox(x, z, [3, 5.98, 2.12, 3.18]))
				);
			};
			if (area === "lift" && next.z < CAGE_BACK) next.z = Math.min(CAGE_BACK, Math.max(next.z, at.z) + dt * 1.6);
			if (floor !== GROUND) pushOut(next, [[-1.05, 0.3, 2.4, 4.25], ...FURNITURE[floor]], [[SPOT[0], SPOT[1], 0.4], [3.5, 3.5, 0.2], [-3.5, 3.5, 0.2], ...colleagues[floor]]);
			if (free(next.x, at.z)) at.x = next.x;
			else speed.x = 0;
			if (free(at.x, next.z)) at.z = next.z;
			else speed.z = 0;
			if (area === "lift") {
				if (docked && !inBox(at.x, at.z, CAGE)) area = floor === GROUND ? "ground" : floor;
			} else if (docked && inBox(at.x, at.z, CAGE)) board();
		}

		const floorY = area === "ground" ? groundHeight(at.x, at.z) : area === "lift" ? lift.value + 0.1 : LEVELS[area as number] + 0.13;
		if (airborne) {
			vy -= 24 * dt;
			y += vy * dt;
			if (y <= floorY && vy < 0) {
				y = floorY;
				airborne = false;
			}
		} else y = area === "lift" ? floorY : y + (floorY - y) * Math.min(1, dt * 16);
	};

	const findAction = (visitors: boolean): { act: Action; at: V3 } | null => {
		if (hop || area === "trolley") return null;
		const options: { act: Action; at: V3; score: number }[] = [];
		const offer = (act: Action, point: V3, reach: number, penalty = 0) => {
			const [dx, dz] = [point[0] - at.x, point[2] - at.z];
			const d = Math.hypot(dx, dz);
			// Only what is in front of you, and first of all what you look at.
			const ahead = d < 0.6 ? 1 : (-Math.sin(look.yaw) * dx - Math.cos(look.yaw) * dz) / d;
			if (d < reach && ahead > 0.35) options.push({ act, at: point, score: d + (1 - ahead) * 5 + penalty });
		};
		if (hands.busy) return null;
		if (area === "lift") {
			if (!liftReady(liftFloor)) return null;
			return { act: { kind: "lift", floor: liftFloor }, at: [LIFT.x, -9, LIFT.z] };
		}
		offer({ kind: "egg", egg: "cat" }, [cat.x, cat.y + 1.75, cat.z], 2.6, cat.following ? 1.5 : -1);
		if (area === "ground") {
			if (Math.abs(at.z - TRACK_Z) < 5.6) {
				const side = TRACK_Z + Math.sign(at.z - TRACK_Z) * 1.3;
				WAGON_X.forEach((x, index) => offer({ kind: "stop", section: "projects", index }, [TRAIN_X + x, 4.9, side], 4.2));
				offer({ kind: "egg", egg: "whistle" }, [TRAIN_X + 5.6, 4.7, side], 4, 0.4);
			}
			STOVE_X.forEach((x, index) => offer({ kind: "stop", section: "skills", index }, [x, 3.9, 2.4], 6.6));
			offer({ kind: "stop", section: "contact", index: 0 }, [PHONE[0], 3.4, PHONE[1]], 3);
			offer({ kind: "egg", egg: "permon" }, [HEADFRAME_X + 0.9, 2.5, 3.1], 2.8);
			offer({ kind: "cv" }, [KIOSK[0], 3.2, KIOSK[1] + 1.2], 3.4);
			TALKERS.forEach(([x, z], index) => offer({ kind: "talk", index }, [x, 2.6, z], 2.8));
			if (ride === 0) offer({ kind: "trolley", up: true }, [-14.1, 3.1, 2], 3.6);
		} else {
			const level = area as number;
			offer({ kind: "stop", section: "experience", index: level }, [SPOT[0], LEVELS[level] + 2.7, SPOT[1]], 3);
			if (level === 2) offer({ kind: "egg", egg: "duck" }, [DUCK[0], LEVELS[2] + 1.9, DUCK[1]], 2.2);
			if (level === 0) {
				if (ride === 1) offer({ kind: "trolley", up: false }, [-4.6, LEVELS[0] + 2.2, 0.65], 2.4);
				if (visitors) options.push({ act: { kind: "egg", egg: "ufo" }, at: [24, 32.5, -9], score: 9 });
			}
		}
		return options.sort((a, b) => a.score - b.score)[0] ?? null;
	};

	/** The cat keeps you company from behind, and gets out of the way when you walk at her. */
	const updateCat = (dt: number) => {
		cat.pace = 0;
		if (petting > 0) {
			// Comes close enough to be stroked.
			const d = Math.hypot(cat.x - at.x, cat.z - at.z) || 1;
			const k = (1.3 / d - 1) * (1 - Math.exp(-dt * 8));
			cat.x += (cat.x - at.x) * k;
			cat.z += (cat.z - at.z) * k;
			return;
		}
		if (!cat.following) return;
		const riding = area === "lift" || area === "trolley" || hop !== null;
		const pace = Math.hypot(speed.x, speed.z);
		const walking = pace > 0.6;
		const [fx, fz] = walking ? [speed.x / pace, speed.z / pace] : [-Math.sin(look.yaw), -Math.cos(look.yaw)];
		const [ox, oz] = [cat.x - at.x, cat.z - at.z];
		const apart = Math.hypot(ox, oz);
		const goal = { x: cat.x, z: cat.z };
		if (riding) Object.assign(goal, { x: at.x - fx * 0.35, z: at.z - fz * 0.35 });
		else if (walking) {
			// Goes around you on the side she is already on, never through you.
			const side = ox * -fz + oz * fx < 0 ? -1 : 1;
			const [aside, behind] = ox * fx + oz * fz > -0.4 * apart ? [1.5, 0.8] : [0.5, 2];
			Object.assign(goal, { x: at.x - fz * side * aside - fx * behind, z: at.z + fx * side * aside - fz * behind });
		} else if (apart > 2.6) Object.assign(goal, { x: at.x + (ox / apart) * 1.9, z: at.z + (oz / apart) * 1.9 });
		if (area === "ground") pushOut(goal, BOXES, ROUNDS);
		else if (typeof area === "number") Object.assign(goal, { x: THREE.MathUtils.clamp(goal.x, -3.8, 3.8), z: THREE.MathUtils.clamp(goal.z, 4.5, 5.6) });
		const [dx, dz] = [goal.x - cat.x, goal.z - cat.z];
		const d = Math.hypot(dx, dz);
		if (riding || d > 9 || Math.abs(y - cat.y) > 2.5) {
			Object.assign(cat, { ...goal, y: riding ? y : cat.y });
			if (Math.abs(y - cat.y) > 1) cat.y = y;
			return;
		}
		cat.y += ((area === "ground" ? groundHeight(cat.x, cat.z) : LEVELS[area as number] + 0.13) - cat.y) * Math.min(1, dt * 14);
		const turnTo = (angle: number, speed: number) => {
			cat.turn += (THREE.MathUtils.euclideanModulo(angle - cat.turn + Math.PI, Math.PI * 2) - Math.PI) * (1 - Math.exp(-dt * speed));
		};
		if (d < 0.5) return turnTo(Math.atan2(at.x - cat.x, at.z - cat.z), 3);
		const step = Math.min(d, Math.max(3, pace * 1.35, d * 3.2) * dt);
		cat.x += (dx / d) * step;
		cat.z += (dz / d) * step;
		if (area === "ground") pushOut(cat, BOXES, ROUNDS);
		turnTo(Math.atan2(dx, dz), 10);
		cat.pace = step / dt;
	};

	return {
		marker,
		hands,
		look,
		at,
		cat,
		get y() {
			return y;
		},
		get area() {
			return area;
		},
		get action() {
			return action?.act ?? null;
		},
		/** The floor the lift stands at or travels to, or whose button is being pressed. */
		get liftFloor() {
			return pressing ?? liftFloor;
		},
		get lift() {
			return lift.value;
		},
		get trolley() {
			return rideAt(ride);
		},
		get x() {
			return at.x;
		},
		get z() {
			return at.z;
		},
		/** The platform whose Daniel is being talked to, if any. */
		get talking() {
			return errand && typeof area === "number" ? area : null;
		},
		/** Puts the camera behind the visitor's eyes, nodding along with every step. */
		see(camera: THREE.PerspectiveCamera) {
			const bob = calm ? 0 : 1;
			const beat = Math.sin(clock * 5.2) * 0.012;
			camera.position.set(at.x + hands.lean.x, y + EYES + bob * (Math.abs(Math.sin(stride)) * 0.075 * bounce + beat) - petting * 0.25, at.z + hands.lean.z);
			camera.rotation.set(look.pitch + bob * beat * 0.5, look.yaw, bob * Math.sin(stride) * 0.007 * bounce, "YXZ");
		},
		turn(yaw: number, pitch: number) {
			// A trembling hand doesn't stop a look at something.
			if (gaze && (petting > 0 || (lock && lock.firm > 0) || Math.abs(yaw) + Math.abs(pitch) < 0.008)) return;
			gaze = null;
			lock = null;
			if (nod?.to === "buttons") nod = null;
			look.yaw += yaw;
			look.pitch = THREE.MathUtils.clamp(look.pitch + pitch, -1.2, 1.25);
		},
		setInput(x: number, up: number, run: boolean, turn = 0) {
			input = { x, y: up, run, turn };
		},
		jump() {
			if (airborne || hop || errand || area === "trolley" || area === "lift") return;
			airborne = true;
			vy = 7.6;
		},
		/** Puts a finger on a button of the lift, and off it goes. */
		press(floor: number, button: () => THREE.Vector3, look: boolean, pressed: () => void) {
			const ready = () => area === "lift" && liftReady(liftFloor) && floor !== liftFloor;
			if (!ready() || hands.busy) return;
			if (look) nod = { to: "buttons", left: 0.4 };
			pressing = floor;
			const pose = () => poses.press(button());
			hands.play(
				"right",
				{ pose, time: 0.3, done: () => {
					pressing = null;
					if (!ready()) return;
					liftFloor = floor;
					nod = { to: "exit", left: 0.55 };
					pressed();
				} },
				{ pose, time: 0.14 },
				{ pose: poses.rest, time: 0.32 },
			);
		},
		/** Waves at someone. Those far away are kept in sight. */
		greet(who: () => THREE.Vector3, far = false) {
			const pose = () => poses.wave(calm);
			hands.play("right", { pose, time: 0.32 }, { pose, time: 1.35 }, { pose: poses.rest, time: 0.3 });
			if (far) lock = { on: who, left: 3.1, firm: 1.9 };
			else {
				const { x, y: height, z } = who();
				lookAt(x, height, z);
			}
		},
		/** Goes to the telephone and picks it up. */
		call(then: () => void) {
			const stand = { x: PHONE[0], z: PHONE[1] + 1 };
			calling = true;
			stepUp(stand, 0.6, () => pickUp(then));
			lookAt(HOOK[0] + 0.1, HOOK[1], HOOK[2], stand);
		},
		/** Takes a CV from the counter and holds it up. */
		takeCv(then: () => void) {
			const stand = { x: PAPERS[0], z: PAPERS[2] + 0.62 };
			const spot = new THREE.Vector3(...PAPERS);
			stepUp(stand, 1.6, () => {
				reading = true;
				hands.play(
					"right",
					{ pose: () => poses.take(spot), time: 0.42 },
					{ pose: poses.read, time: 0.5, carry: "sheet", done: () => {
						gaze = { yaw: 0, pitch: 0 };
					} },
					{ pose: poses.read, time: 0.25, carry: "sheet", done: then },
					{ pose: poses.read, time: 0.01, carry: "sheet", until: () => !reading, done: () => {
						errand = null;
						level();
					} },
					{ pose: poses.rest, time: 0.4, carry: "sheet" },
				);
			});
			lookAt(...PAPERS, stand);
		},
		/** The CV has been read. */
		putDown() {
			reading = false;
		},
		settle,
		/** Moves the hand. Goes after the camera, which it is seen from. */
		reach(dt: number, camera: THREE.PerspectiveCamera) {
			hands.update(dt, camera, at);
		},
		rideTrolley(up: boolean) {
			const [x, ty, z] = rideAt(up ? 0 : 1);
			leap([x, ty + 0.35, z], "trolley");
			rideDirection = up ? 1 : -1;
			gaze = { yaw: up ? -Math.PI / 2 : Math.PI / 2, pitch: up ? 0.12 : -0.2 };
		},
		pet() {
			petting = 1.3;
			cat.following = true;
			const d = Math.hypot(cat.x - at.x, cat.z - at.z) || 1;
			lookAt(at.x + ((cat.x - at.x) / d) * 1.3, cat.y + 1.25, at.z + ((cat.z - at.z) / d) * 1.3);
			cat.turn = Math.atan2(at.x - cat.x, at.z - cat.z);
			hands.play("right", { pose: poses.stroke, time: 0.25 }, { pose: poses.stroke, time: 0.8 }, { pose: poses.rest, time: 0.25 });
		},
		/** Walks, or jumps straight, to whatever the open panel is about. */
		visit(stop: Stop, here = false) {
			if (!stop && errand) level();
			errand = null;
			approach = null;
			if (stop?.section !== "contact") {
				// The hand hangs up on its own. Anything else it was doing is over.
				if (stop && hands.busy) settle();
				calling = false;
			}
			if (!stop) return;
			const place = placeFor(stop);
			if (stop.section === "contact" && !calling) pickUp();
			else if (here && area === place.area && stop.section !== "contact") {
				// Asked on the spot, so only the head turns.
				errand = { x: at.x, z: at.z };
				return lookAt(...place.at);
			}
			hop = null;
			const apart = Math.hypot(place.x - at.x, place.z - at.z) > 6 || (area === "ground" && at.z > TRACK_Z !== place.z > TRACK_Z);
			if (area !== place.area || apart) {
				area = place.area;
				Object.assign(at, { x: place.x, z: place.z });
				y = area === "ground" ? groundHeight(at.x, at.z) : LEVELS[area as number] + 0.13;
				airborne = false;
				rideDirection = 0;
				if (ride > 0) ride = area === 0 ? 1 : 0;
				if (typeof area === "number") {
					liftFloor = area;
					lift.set(LEVELS[area]);
				}
				if (cat.following) Object.assign(cat, area === "ground" ? { x: at.x + 0.9, y, z: at.z + 1.6 } : { x: at.x + 1.5, y, z: at.z });
			}
			errand = place;
			lookAt(...place.at, place, (typeof area === "number" ? LEVELS[area] + 0.13 : groundHeight(place.x, place.z)) + EYES);
		},
		update(dt: number, visitors: boolean) {
			clock += dt;
			if (petting > 0 && petting <= dt) level();
			petting = Math.max(0, petting - dt);
			if (approach && errand) {
				approach.left -= dt;
				if (Math.hypot(errand.x - at.x, errand.z - at.z) < (approach.via.length ? 0.4 : 0.2) || approach.left <= 0) {
					const next = approach.via.shift();
					if (next) errand = next;
					else {
						const { then } = approach;
						approach = null;
						then();
					}
				}
			}
			if (lock) {
				lock.left -= dt;
				lock.firm -= dt;
				const { x, y: height, z } = lock.on();
				lookAt(x, height, z);
				if (lock.left <= 0) {
					lock = null;
					level();
				}
			}
			lift.to(floorHeight(liftFloor), dt);

			if (hop) {
				hop.t = Math.min(1, hop.t + dt / 0.5);
				const [k, a, b] = [hop.t, hop.from, hop.to];
				at.x = a[0] + (b[0] - a[0]) * k;
				at.z = a[2] + (b[2] - a[2]) * k;
				y = a[1] + (b[1] - a[1]) * k + Math.sin(k * Math.PI) * 1.1;
				if (k === 1) {
					area = hop.area;
					hop = null;
				}
			} else if (area === "trolley") {
				ride = THREE.MathUtils.clamp(ride + (rideDirection * dt) / 6.5, 0, 1);
				const [x, ty, z] = rideAt(ride);
				Object.assign(at, { x, z });
				y = ty + 0.35;
				if (rideDirection > 0 && ride === 1) {
					leap([-3.1, LEVELS[0] + 0.13, 0.7], 0);
					gaze = { yaw: -2.5, pitch: -0.05 };
				}
				else if (rideDirection < 0 && ride === 0) leap([-14.1, 0.08, 4.2], "ground");
			} else if (petting === 0 || errand) move(dt, look.yaw);
			else speed = { x: 0, z: 0 };

			// The lift comes when someone waits for it; the trolley rolls back down on its own.
			const floor = area === "ground" ? GROUND : typeof area === "number" ? area : null;
			if (floor !== null && Math.hypot(at.x - LIFT.x, at.z - LIFT.z) < 5.5) liftFloor = floor;
			if (area !== "trolley" && !hop && ride > 0 && area !== 0) ride = Math.max(0, ride - dt / 5);

			if (nod) {
				nod.left -= dt;
				if (area !== "lift") nod = null;
				else if (nod.to === "buttons") lookAt(LIFT.x, lift.value + PANEL.height, LIFT.z - PANEL.depth);
				else if (nod.left <= 0) gaze = { yaw: liftFloor === GROUND ? Math.PI : Math.PI / 2, pitch: -0.05 };
				if (nod && nod.left <= 0) nod = null;
			}
			if (input.turn) this.turn(-input.turn * dt * 2.1, 0);
			if (gaze) {
				const k = calm ? 1 : 1 - Math.exp(-dt * 5);
				const aside = THREE.MathUtils.euclideanModulo(gaze.yaw - look.yaw + Math.PI, Math.PI * 2) - Math.PI;
				look.yaw += aside * k;
				look.pitch += (gaze.pitch - look.pitch) * k;
				if (!errand && petting === 0 && area !== "trolley" && Math.abs(gaze.pitch - look.pitch) + Math.abs(aside) < 0.01) gaze = null;
			}
			const pace = airborne || hop || area === "trolley" ? 0 : Math.hypot(speed.x, speed.z);
			stride += pace * dt * 1.9;
			bounce += (Math.min(1, pace / 4) - bounce) * Math.min(1, dt * 9);

			updateCat(dt);
			// Longer and quicker steps the faster she goes, so her paws keep up with the ground.
			cat.reach += (Math.min(1, cat.pace / 7) * 0.45 + (cat.pace > 0.3 ? 0.35 : 0) - cat.reach) * Math.min(1, dt * 10);
			cat.stride += Math.min(26, (cat.pace * Math.PI) / (0.94 * Math.sin(Math.max(0.35, cat.reach)))) * dt;
			action = errand ? null : findAction(visitors);
			marker.visible = action !== null;
			if (action) {
				marker.position.set(action.at[0], action.at[1] + Math.sin(clock * 4) * 0.06, action.at[2]);
				marker.scale.setScalar(THREE.MathUtils.clamp(Math.hypot(action.at[0] - at.x, action.at[2] - at.z) / 5, 0.3, 1.3));
			}
			marker.rotation.y = clock * 1.8;
		},
	};
}

