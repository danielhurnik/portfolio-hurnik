import * as THREE from "three";
import { Kit, type Materials, type V3 } from "./kit";

/** Height of each furnace platform. Index 0 is the newest job, at the top. */
export const LEVELS = [16.4, 12.4, 8.4, 4.4];
export const STOVE_X = [9.5, 13.7, 17.9, 22.1];
export const HEADFRAME_X = -20;
export const TRACK_Z = 12.5;
export const LADLE_Z = 6.1;
/** The stop at the foot of the lift: a landing as high as the cabin floor, with stairs to the yard. */
export const LANDING = { left: 4.3, right: 6.6, back: 1.5, edge: 3.36, front: 5, height: 0.8, steps: 3, tread: 0.42 };
/** The walkway through the yard, from the level crossing to the phone box, and the lamps along it. */
export const WALKWAY = { from: -17, to: 24.3, near: 9.7, far: 7.9 };
export const LAMPS = { x: [-33, -25.5, -15, -7, 7, 14.5, 22, 29.5], z: 10.1 };
/** Where the first wagon stands. */
export const TRAIN_X = 11;
/** The part of the works that can be walked. */
export const BOX = { left: -38, right: 38, back: -21, front: 22 };
/** The rails of the inclined hoist lean by this much, and run slightly aside. */
const TROLLEY = { slope: Math.atan2(18, Math.hypot(11.1, 1.6)), turn: Math.atan2(1.6, 11.1) };
/** Where the trolley is, with its wheels on the rails: 0 is at the bottom and 1 at the very top. */
export function trolleyAt(k: number): V3 {
	const t = 0.04 + 0.925 * k;
	// From the middle of the rail to the axles, square to the slope, and from there to the floor of the trolley.
	const off = 0.13 + 0.25;
	return [-14.5 + 11.1 * t - Math.sin(TROLLEY.slope) * off, 0.4 + 18 * t + Math.cos(TROLLEY.slope) * off - 0.45, 2 - 1.6 * t];
}
/** The painted walls around it. One closed ring with rounded corners, so nothing gives away where it ends. */
export const WALLS = { left: -50, right: 50, back: -21, front: 44, top: 40, corner: 14 };
/** Platforms reach further out at the front, leaving room to walk past the desks. */
const FRONT = 1.6;
/** Position of each wagon along the train, relative to the first. */
export const WAGON_X = [0, -6, -12, -18, -24, -30];

const CORNERS: [number, number][] = [[-1, -1], [1, -1], [1, 1], [-1, 1]];

/** Repeatable random numbers, so the scenery is the same on every visit. */
const seeded = (seed: number) => () => {
	seed = (seed * 16807) % 2147483647;
	return seed / 2147483647;
};

const glowMaterial = () => new THREE.MeshBasicMaterial({ color: "#000000" });

/** Handrail along straight runs, given as pairs of corners. */
function railing(kit: Kit, mat: THREE.Material, y: number, runs: [number, number, number, number][]) {
	for (const [x0, z0, x1, z1] of runs) {
		kit.beam(mat, [x0, y + 0.95, z0], [x1, y + 0.95, z1], 0.09);
		const posts = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.7));
		for (let s = 0; s <= posts; s++) {
			const k = s / posts;
			kit.beam(mat, [x0 + (x1 - x0) * k, y, z0 + (z1 - z0) * k], [x0 + (x1 - x0) * k, y + 0.95, z0 + (z1 - z0) * k], 0.07);
		}
	}
}

/** Where the lift stops at the bottom. The cabin comes down into a pit, so its floor ends up level with the landing. */
function buildLanding(kit: Kit, m: Materials) {
	const { left, right, back, edge, front, height, steps, tread } = LANDING;
	const [middle, width] = [(left + right) / 2, right - left];
	kit.box(m.concrete, [width, height, front - edge], [middle, height / 2, (edge + front) / 2]);
	kit.box(m.concrete, [width, height, 0.2], [middle, height / 2, back + 0.1]);
	kit.box(m.concrete, [0.24, height, edge - back], [right - 0.12, height / 2, (back + edge) / 2]);
	kit.box(m.steelDark, [width, 0.1, edge - back], [middle, 0.1, (back + edge) / 2]);
	kit.box(m.yellow, [width, 0.03, 0.14], [middle, height + 0.01, edge + 0.07]);

	const rise = height / (steps + 1);
	for (let i = 0; i < steps; i++) {
		const top = height - rise * (i + 1);
		const z = front + tread * (i + 0.5);
		kit.box(m.concrete, [width, top, tread], [middle, top / 2, z]);
		kit.box(m.yellow, [width, 0.03, 0.08], [middle, top + 0.01, z + tread / 2 - 0.04]);
	}
	kit.box(m.yellow, [width, 0.03, 0.08], [middle, height + 0.01, front - 0.04]);

	// Handrails: down both sides of the stairs, and along the open side of the landing.
	const foot = front + tread * steps;
	for (const x of [left + 0.07, right - 0.07]) {
		kit.beam(m.yellow, [x, height, front], [x, height + 0.95, front], 0.08);
		kit.beam(m.yellow, [x, 0, foot], [x, 1.05, foot], 0.08);
		kit.beam(m.yellow, [x, height + 0.95, front], [x, 1.05, foot], 0.09);
	}
	kit.beam(m.yellow, [right - 0.07, height + 0.95, edge + 0.1], [right - 0.07, height + 0.95, front], 0.09);
	kit.beam(m.yellow, [right - 0.07, height, edge + 0.1], [right - 0.07, height + 0.95, edge + 0.1], 0.08);
	kit.beam(m.yellow, [right - 0.07, height + 0.5, edge + 0.1], [right - 0.07, height + 0.5, front], 0.06);

	// The sign above the entrance needs no words: up and down.
	kit.box(m.yellow, [1.5, 0.62, 0.1], [5.39, 3.95, 3.56]);
	kit.put(m.steelDark, new THREE.CylinderGeometry(0.22, 0.22, 0.06, 3), [5.08, 3.92, 3.62], [-Math.PI / 2, 0, 0]);
	kit.put(m.steelDark, new THREE.CylinderGeometry(0.22, 0.22, 0.06, 3), [5.7, 3.98, 3.62], [Math.PI / 2, 0, 0]);
	kit.box(m.lamp, [1.5, 0.07, 0.24], [5.39, 3.6, 3.62]);
}

/** The blast furnace with its viewing tower: one platform per job. */
export function buildFurnace(m: Materials) {
	const kit = new Kit();
	const h = 3.5;

	// The base leaves out one corner for the lift.
	const { left: inner, back: rear } = LANDING;
	kit.box(m.concrete, [inner + 5.25, 0.7, 10.5], [(inner - 5.25) / 2, 0.35, 0]);
	kit.box(m.concrete, [5.25 - inner, 0.7, rear + 5.25], [(inner + 5.25) / 2, 0.35, (rear - 5.25) / 2]);
	buildLanding(kit, m);
	kit.lathe(
		m.rust,
		[[0, 0.7], [2.35, 0.7], [2.35, 3.2], [2.75, 5], [2.65, 6], [1.75, 14.2], [1.45, 15.2], [1.45, 17.6], [0, 17.9]],
		[0, 0, 0],
	);
	for (const [r, y] of [[2.5, 2.8], [2.62, 7], [2.3, 9.8], [2.0, 12.9]]) {
		kit.cyl(m.rustDark, r, r, 0.32, [0, y, 0], 20);
	}
	// The ring main that feeds hot air into the hearth.
	kit.put(m.yellow, new THREE.TorusGeometry(3.15, 0.34, 8, 28), [0, 2.9, 0], [Math.PI / 2, 0, 0]);

	for (const [x, z] of CORNERS) kit.beam(m.steel, [x * h, 0.6, z * h], [x * h, 20, z * h], 0.42);
	const heights = [0.7, ...[...LEVELS].reverse(), 20];
	for (let i = 0; i < heights.length - 1; i++) {
		CORNERS.forEach(([x, z], c) => {
			const [nx, nz] = CORNERS[(c + 1) % 4];
			// Leave the front face open so the furnace stays visible.
			if (z === 1 && nz === 1) return;
			// The trolley unloads on the left at the top, the lift on the right.
			if (i === 4 && x === -1 && nx === -1) return;
			kit.beam(m.steel, [x * h, heights[i], z * h], [nx * h, heights[i + 1], nz * h], 0.16);
			if (x !== 1 || nx !== 1) kit.beam(m.steel, [nx * h, heights[i], nz * h], [x * h, heights[i + 1], z * h], 0.16);
		});
	}

	const rings: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[] = [];
	const group = new THREE.Group();
	LEVELS.forEach((y, level) => {
		const s = 4.35;
		const f = s + FRONT;
		for (const [w, d, x, z] of [[s * 2, 1.7 + FRONT, 0, f - (1.7 + FRONT) / 2], [s * 2, 1.7, 0, 0.85 - s], [1.7, s * 2, s - 0.85, 0], [1.7, s * 2, 0.85 - s, 0]]) {
			kit.box(m.steelDark, [w, 0.26, d], [x, y, z]);
		}
		const e = s - 0.08;
		const left: [number, number, number, number][] = level === 0 ? [[-e, f - 0.08, -e, 1.7], [-e, -0.4, -e, -e]] : [[-e, f - 0.08, -e, -e]];
		railing(kit, m.yellow, y + 0.1, [...left, [-e, -e, e, -e], [e, -e, e, 1.9], [e, 3.35, e, f - 0.08], [e, f - 0.08, -e, f - 0.08]]);
		const edge = new Kit();
		const mat = glowMaterial();
		for (const [w, d, x, z] of [[s * 2 + 0.2, 0.14, 0, f + 0.05], [s * 2 + 0.2, 0.14, 0, -s - 0.05], [0.14, s * 2 + FRONT, s + 0.05, FRONT / 2], [0.14, s * 2 + FRONT, -s - 0.05, FRONT / 2]]) {
			edge.box(mat, [w, 0.3, d], [x, y, z]);
		}
		const ring = edge.build(false).children[0] as THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
		rings.push(ring);
		group.add(ring);
		for (const [x, z] of CORNERS) kit.box(m.lamp, [0.3, 0.3, 0.3], [x * (s - 0.3), y + 1.1, z > 0 ? f - 0.25 : 0.3 - s]);
	});

	// Gas uptakes and the big downcomer to the dust catcher.
	for (const [x, z] of CORNERS) {
		kit.pipe(m.yellow, [[x * 0.9, 17, z * 0.9], [x * 1.9, 18.6, z * 1.9], [x * 1.5, 20.4, z * 1.5], [0, 21.6, 0]], 0.36, 16, 8);
	}
	kit.pipe(m.yellow, [[0, 21.4, 0], [-2.4, 22, -2], [-5.4, 19, -4.4], [-7.2, 13, -6], [-7.2, 9.6, -6]], 0.68, 34, 12);
	kit.lathe(m.steel, [[0, 1.6], [0.6, 1.6], [2, 4.2], [2, 8], [0.7, 9.8], [0, 9.8]], [-7.2, 0, -6], 14);
	for (const [x, z] of CORNERS) kit.beam(m.steelDark, [-7.2 + x * 1.7, 0, -6 + z * 1.7], [-7.2 + x * 1.5, 5, -6 + z * 1.5], 0.24);

	// The viewing tower: a spiral ramp up to a glazed cabin.
	kit.cyl(m.steelDark, 0.62, 0.8, 7.5, [0, 24, 0], 10);
	const spiral: V3[] = [];
	for (let i = 0; i <= 40; i++) {
		const a = (i / 40) * Math.PI * 5;
		const r = 2.5 - i * 0.012;
		spiral.push([Math.cos(a) * r, 20.4 + (i / 40) * 5.6, Math.sin(a) * r]);
	}
	kit.pipe(m.steel, spiral, 0.2, 130, 6);
	for (let i = 0; i <= 40; i += 4) kit.beam(m.steel, [0, spiral[i][1], 0], spiral[i], 0.1);
	kit.cyl(m.steel, 2.9, 2.3, 0.5, [0, 26.5, 0], 18);
	kit.cyl(m.lamp, 2.7, 2.7, 1.35, [0, 27.4, 0], 18);
	for (let i = 0; i < 9; i++) {
		const a = (i / 9) * Math.PI * 2;
		kit.beam(m.steelDark, [Math.cos(a) * 2.72, 26.7, Math.sin(a) * 2.72], [Math.cos(a) * 2.72, 28.1, Math.sin(a) * 2.72], 0.12);
	}
	kit.cyl(m.steelDark, 2.3, 3, 0.4, [0, 28.25, 0], 18);
	kit.beam(m.steelDark, [0, 28.3, 0], [0, 32.4, 0], 0.16);
	kit.box(m.signal, [0.34, 0.34, 0.34], [0, 32.5, 0]);

	// Inclined skip hoist that carried ore to the top.
	for (const z of [-0.9, 0.9]) {
		kit.beam(m.steel, [-14.5, 0.4, 2 + z], [-3.4, 18.4, 0.4 + z], 0.26);
		kit.beam(m.steel, [-14.5, 1.7, 2 + z], [-3.4, 19.7, 0.4 + z], 0.16);
	}
	for (let i = 0; i < 13; i++) {
		const k = i / 13;
		const k2 = (i + 1) / 13;
		const at = (t: number, up: number, z: number): V3 => [-14.5 + 11.1 * t, 0.4 + 18 * t + up, 2 - 1.6 * t + z];
		for (const z of [-0.9, 0.9]) kit.beam(m.steel, at(k, 0, z), at(k2, 1.3, z), 0.1);
		// The cross bars hang low enough for the trolley to pass over them.
		for (const z of [-0.9, 0.9]) kit.beam(m.steel, at(k, 0, z), at(k, -1.25, z), 0.1);
		kit.beam(m.steel, at(k, -1.25, -0.9), at(k, -1.25, 0.9), 0.12);
	}
	kit.beam(m.steelDark, [-9, 0, 0.4], [-8.8, 9.5, 0.24], 0.26);
	kit.beam(m.steelDark, [-9, 0, 2], [-8.8, 9.5, 2.12], 0.26);

	// The tap: a runner of molten iron leading to a ladle. Short enough to walk around.
	kit.box(m.concrete, [1.7, 0.7, 3], [1, 0.75, 3.7]);
	kit.box(m.molten, [0.62, 0.12, 3.1], [1, 1.12, 3.7]);
	kit.box(m.molten, [0.9, 0.9, 0.2], [1, 1.5, 2.35]);
	kit.cyl(m.steelDark, 1.25, 0.95, 1.5, [1, 0.85, LADLE_Z], 14);
	kit.cyl(m.molten, 1.05, 1.05, 0.08, [1, 1.58, LADLE_Z], 14);

	group.add(kit.build());

	// The trolley stays level between the rails. Its wheels sit one above the other on the slope.
	const tub = new Kit().box(m.yellow, [1.4, 0.12, 1.4], [0, 0.26, 0]);
	for (const side of [-1, 1]) {
		tub.box(m.yellow, [1.4, 0.75, 0.1], [0, 0.6, side * 0.65]).box(m.yellow, [0.1, 0.75, 1.4], [side * 0.65, 0.6, 0]);
		const [dx, dy] = [Math.cos(TROLLEY.slope) * 0.6, Math.sin(TROLLEY.slope) * 0.6];
		tub.beam(m.steelDark, [-dx * 1.25, 0.45 - dy * 1.25, side * 0.725], [dx * 1.25, 0.45 + dy * 1.25, side * 0.725], 0.09);
		for (const end of [-1, 1]) {
			const [x, y] = [end * dx, 0.45 + end * dy];
			tub.cyl(m.steel, 0.25, 0.25, 0.075, [x, y, side * 0.805], 24, [Math.PI / 2, 0, 0]);
			// A wider rim on the inside keeps it on the rail.
			tub.cyl(m.steelDark, 0.29, 0.29, 0.02, [x, y, side * 0.762], 24, [Math.PI / 2, 0, 0]);
			tub.cyl(m.yellow, 0.07, 0.07, 0.1, [x, y, side * 0.81], 12, [Math.PI / 2, 0, 0]);
		}
	}
	const skip = tub.build();
	skip.rotation.y = TROLLEY.turn;
	group.add(skip);

	// An open cage with a lit ceiling, so you can see who is riding.
	const liftMat = glowMaterial();
	const cage = new Kit().box(m.yellow, [1.5, 0.2, 1.3], [0, 0, 0]).box(m.yellow, [1.5, 0.16, 1.3], [0, 2.65, 0]).box(m.steelDark, [1.4, 2.6, 0.08], [0, 1.3, -0.58]);
	for (const x of [-0.7, 0.7]) for (const z of [-0.58, 0.58]) cage.beam(m.yellow, [x, 0, z], [x, 2.65, z], 0.09);
	cage.box(liftMat, [1.1, 0.06, 0.8], [0, 2.54, 0]);
	const lift = cage.build();
	lift.position.set(5.3, LEVELS[3], 2.6);
	group.add(lift);

	// The shaft: four posts tied to every platform, open to the front and to the furnace.
	const [left, right, back, front, crown] = [4.62, 6.16, 1.8, 3.42, 20.5];
	const shaft = new Kit();
	for (const x of [left, right]) for (const z of [back, front]) shaft.beam(m.steelDark, [x, 0, z], [x, crown, z], 0.14);
	const ties = [0.7, ...[...LEVELS].reverse(), crown];
	ties.forEach((y, i) => {
		shaft.beam(m.steelDark, [left, y, back], [right, y, back], 0.12);
		shaft.beam(m.steelDark, [right, y, back], [right, y, front], 0.12);
		if (i > 0) shaft.beam(m.steelDark, [left, ties[i - 1], back], [right, y, back], 0.08);
		if (y !== crown) for (const z of [back, front]) shaft.beam(m.steelDark, [4.2, y, z], [left, y, z], 0.16);
	});
	shaft.beam(m.steelDark, [left, crown, front], [right, crown, front], 0.12);
	shaft.beam(m.steelDark, [left, crown, back], [left, crown, front], 0.12);
	for (const z of [back, front]) shaft.beam(m.steel, [3.5, 19.8, 3.5], [left, crown, z], 0.16);

	// The winding wheel on top. The cabin hangs on one side of it and its counterweight on the other.
	const [cabinX, weightX, axle] = [5.3, 6.46, 21.5];
	const radius = (weightX - cabinX) / 2;
	const hub = cabinX + radius;
	for (const z of [back, front]) for (const x of [left, right]) shaft.beam(m.yellow, [x, crown, z], [hub, axle, z], 0.16);
	shaft.beam(m.steelDark, [hub, axle, back - 0.1], [hub, axle, front + 0.1], 0.14);
	group.add(shaft.build());
	const spokes = new Kit().put(m.yellow, new THREE.TorusGeometry(radius, 0.09, 8, 24), [0, 0, 0]);
	for (let i = 0; i < 3; i++) {
		const [c, s] = [Math.cos((i * Math.PI) / 3) * radius, Math.sin((i * Math.PI) / 3) * radius];
		spokes.beam(m.yellow, [-c, -s, 0], [c, s, 0], 0.09);
	}
	const wheel = spokes.build();
	wheel.position.set(hub, axle, 2.6);
	const weight = new Kit().box(m.rustDark, [0.3, 1.6, 0.8], [0, 0, 0]).box(m.yellow, [0.32, 0.16, 0.82], [0, 0.5, 0]).build();
	weight.position.set(weightX, 0, 2.6);
	// One unit long, hanging down from the wheel; stretched to reach whatever it carries.
	const cable = (x: number) => {
		const made = new Kit().box(m.steelDark, [0.06, 1, 0.06], [0, -0.5, 0]).build();
		made.position.set(x, axle, 2.6);
		return made;
	};
	const cables = [cable(cabinX), cable(weightX)];
	const hoist = new THREE.Group().add(wheel, weight, ...cables);
	group.add(hoist);
	/** Moves the cabin, and with it the wheel, the cables and the counterweight. */
	const setLift = (y: number) => {
		lift.position.y = y;
		weight.position.y = 18.5 - y;
		cables[0].scale.y = axle - y - 2.65;
		cables[1].scale.y = axle - weight.position.y - 0.8;
		wheel.rotation.z = y / radius;
	};
	setLift(LEVELS[3]);

	return { group, rings, skip, lift, hoist, setLift, liftMat };
}

/** Four hot-blast stoves: one per group of skills, with a heat gauge each. */
export function buildStoves(m: Materials) {
	const kit = new Kit();
	const group = new THREE.Group();
	const gauges: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[] = [];

	kit.box(m.concrete, [17.6, 0.6, 5.4], [15.8, 0.3, 0]);
	STOVE_X.forEach((x) => {
		kit.lathe(
			m.cream,
			[[0, 0.6], [1.7, 0.6], [1.7, 11.4], [1.6, 12.1], [1.28, 12.8], [0.75, 13.25], [0, 13.4]],
			[x, 0, 0],
			28,
		);
		for (const y of [1.1, 4.4, 7.7, 11]) kit.cyl(m.rust, 1.78, 1.78, 0.3, [x, y, 0], 28);
		kit.cyl(m.rust, 0.3, 0.3, 0.9, [x, 13.7, 0], 10);
		kit.box(m.steelDark, [0.86, 8.7, 0.24], [x, 6.05, 1.72]);
		kit.pipe(m.yellow, [[x, 1.9, 1.5], [x, 1.9, 2.5], [x, 2.9, 3]], 0.3, 10, 8);

		const mat = glowMaterial();
		const geo = new THREE.BoxGeometry(0.5, 8.2, 0.14).translate(0, 4.1, 0);
		const gauge = new THREE.Mesh(geo, mat);
		gauge.position.set(x, 1.95, 1.84);
		gauges.push(gauge);
		group.add(gauge);
	});
	// The hot-air main passes behind the lift on its way to the furnace.
	kit.pipe(m.yellow, [[23.4, 3.1, 3], [9, 3.1, 3], [7.2, 3.1, 1.7], [5.9, 3.1, 0.2], [4.3, 3, -0.9], [2.9, 2.9, -1.2]], 0.46, 64, 12);
	kit.box(m.steelDark, [14.4, 0.16, 1], [15.8, 11.4, 2.2]);
	kit.beam(m.yellow, [8.6, 12.4, 2.66], [23, 12.4, 2.66], 0.08);
	for (let x = 8.6; x <= 23; x += 1.44) kit.beam(m.yellow, [x, 11.4, 2.66], [x, 12.4, 2.66], 0.07);

	// Stack behind the stoves.
	kit.cyl(m.brick, 0.95, 1.6, 25, [15.8, 12.5, -7], 16);
	kit.cyl(m.paper, 1.07, 1.12, 1.4, [15.8, 21, -7], 16);
	kit.cyl(m.paper, 1.0, 1.04, 1.4, [15.8, 24, -7], 16);
	group.add(kit.build());
	return { group, gauges };
}

/** The mine headframe. Its wheels turn, faster when a message is sent. */
export function buildHeadframe(m: Materials) {
	const kit = new Kit();
	const x = HEADFRAME_X;
	const top = 12.5;
	const at = (cx: number, y: number, cz: number): V3 => {
		const s = 2.3 - (y / top) * 1.1;
		return [x + cx * s, y, cz * s];
	};
	const steps = [0, 3.2, 6.2, 9.2, top];
	for (const [cx, cz] of CORNERS) kit.beam(m.rust, at(cx, 0, cz), at(cx, top, cz), 0.34);
	for (let i = 0; i < steps.length - 1; i++) {
		CORNERS.forEach(([cx, cz], c) => {
			const [nx, nz] = CORNERS[(c + 1) % 4];
			kit.beam(m.rust, at(cx, steps[i + 1], cz), at(nx, steps[i + 1], nz), 0.2);
			kit.beam(m.rust, at(cx, steps[i], cz), at(nx, steps[i + 1], nz), 0.14);
			kit.beam(m.rust, at(nx, steps[i], nz), at(cx, steps[i + 1], cz), 0.14);
		});
	}
	for (const z of [-1.2, 1.2]) {
		kit.beam(m.rust, [x - 1, top + 0.4, z], [x - 9, 0, z * 2.1], 0.42);
		kit.beam(m.rust, [x - 3.1, 8.9, z * 1.25], [x - 1.4, 7.6, z], 0.18);
	}
	kit.beam(m.rust, [x - 5, 6.3, -1.9], [x - 5, 6.3, 1.9], 0.22);
	kit.box(m.steelDark, [4.2, 0.25, 4.4], [x, top + 0.1, 0]);
	railing(kit, m.yellow, top + 0.2, CORNERS.map(([cx, cz], i) => [x + cx * 2.05, cz * 2.05, x + CORNERS[(i + 1) % 4][0] * 2.05, CORNERS[(i + 1) % 4][1] * 2.05]));
	for (const [cx, cz] of CORNERS) kit.beam(m.rust, [x + cx * 1.9, top, cz * 1.7], [x + cx * 0.4, top + 4.6, cz * 1.5], 0.2);
	kit.box(m.rustDark, [2.4, 0.4, 3.8], [x, top + 4.7, 0]);
	kit.box(m.signal, [0.3, 0.3, 0.3], [x, top + 5.1, 0]);
	kit.box(m.concrete, [6.4, 0.4, 6.4], [x, 0.2, 0]);

	// Winding house.
	kit.box(m.brick, [6.4, 4.6, 6.4], [x - 13, 2.3, 0]);
	kit.box(m.roof, [7, 0.4, 7], [x - 13, 4.8, 0]);
	kit.box(m.roof, [4, 1.2, 4.4], [x - 13, 5.5, 0]);
	for (const wx of [-2, 0, 2]) kit.box(m.lamp, [1, 2.4, 0.12], [x - 13 + wx, 2.5, 3.22]);
	for (const wz of [-2, 0, 2]) kit.box(m.lamp, [0.12, 2.4, 1], [x - 9.78, 2.5, wz]);
	for (const z of [-0.7, 0.7]) {
		kit.beam(m.steelDark, [x - 0.2, top + 4.1, z], [x - 9.9, 3.6, z], 0.07);
		kit.beam(m.steelDark, [x + 1.75, top + 2.3, z], [x + 1.75, 0.4, z], 0.07);
	}

	const group = kit.build();
	const wheels = new THREE.Group();
	wheels.position.set(x, top + 2.35, 0);
	const wk = new Kit();
	for (const z of [-0.7, 0.7]) {
		wk.put(m.yellow, new THREE.TorusGeometry(1.75, 0.17, 8, 30), [0, 0, z]);
		for (let i = 0; i < 4; i++) {
			const a = (i / 4) * Math.PI;
			const c = Math.cos(a) * 1.7;
			const s = Math.sin(a) * 1.7;
			wk.beam(m.yellow, [-c, -s, z], [c, s, z], 0.12);
		}
	}
	wk.cyl(m.steelDark, 0.22, 0.22, 3.4, [0, 0, 0], 10, [Math.PI / 2, 0, 0]);
	wheels.add(wk.build());
	group.add(wheels);
	return { group, wheels };
}

/** A small person, about two metres tall. */
export function person(kit: Kit, m: Materials, shirt: THREE.Material, [x, y, z]: V3, turn = 0, helmet = true) {
	kit.box(m.steelDark, [0.34, 0.8, 0.26], [x, y + 0.4, z], [0, turn, 0]);
	kit.cyl(shirt, 0.24, 0.3, 0.75, [x, y + 1.12, z], 7);
	kit.put(m.skin, new THREE.IcosahedronGeometry(0.2, 2), [x, y + 1.66, z]);
	if (helmet) kit.cyl(m.yellow, 0.1, 0.24, 0.16, [x, y + 1.82, z], 8);
}

function smallTree(kit: Kit, m: Materials, crown: THREE.Material, [x, y, z]: V3, s: number) {
	kit.cyl(m.wood, 0.05 * s, 0.07 * s, 0.5 * s, [x, y + 0.25 * s, z], 5);
	kit.put(crown, new THREE.IcosahedronGeometry(0.34 * s, 2), [x, y + 0.72 * s, z], [0, x * 7, 0]);
}

type Cargo = (elapsed: number) => void;

/** Blast Radius: a graph of code, with a change spreading out from the middle. */
function loadBlastRadius(kit: Kit, m: Materials, parent: THREE.Object3D, x: number): Cargo {
	const nodes: V3[] = [[0, 3.15, 0]];
	for (let i = 0; i < 6; i++) {
		const a = (i / 6) * Math.PI * 2 + 0.3;
		nodes.push([Math.cos(a) * 1.05, 3.15 + Math.sin(a) * 0.85, Math.sin(i * 2.1) * 0.5]);
	}
	for (let i = 0; i < 11; i++) {
		const a = (i / 11) * Math.PI * 2;
		nodes.push([Math.cos(a) * 2.15, 3.2 + Math.sin(a) * 1.42, Math.cos(i * 2.7) * 0.75]);
	}
	for (let i = 1; i <= 6; i++) {
		kit.beam(m.paper, nodes[0], nodes[i], 0.07);
		if (i % 2) kit.beam(m.paper, nodes[i], nodes[(i % 6) + 1], 0.05);
	}
	for (let i = 0; i < 11; i++) {
		const inner = 1 + (Math.round((i / 11) * 6 - 0.3 + 6) % 6);
		kit.beam(m.paper, nodes[inner], nodes[7 + i], 0.05);
		if (i % 3 !== 1) kit.beam(m.paper, nodes[7 + i], nodes[7 + ((i + 1) % 11)], 0.04);
	}
	kit.box(m.steelDark, [4.5, 0.22, 1.9], [0, 1.64, 0]);
	kit.beam(m.steelDark, [0, 1.6, 0], [0, 3.1, 0], 0.16);
	for (const side of [-1.35, 1.35]) kit.beam(m.steelDark, [side, 1.7, 0], [0, 2.7, 0], 0.1);

	const balls = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshBasicMaterial(), nodes.length);
	const matrix = new THREE.Matrix4();
	const reach = nodes.map(([nx, ny]) => Math.hypot(nx, (ny - 3.15) * 1.4) / 2.3);
	const calm = new THREE.Color("#35c2a8");
	const hit = new THREE.Color("#ff4a0c");
	const colour = new THREE.Color();
	balls.position.x = x;
	balls.frustumCulled = false;
	parent.add(balls);
	return (elapsed) => {
		const wave = (elapsed * 0.42) % 1.7;
		nodes.forEach((node, i) => {
			const heat = i === 0 ? 1 : Math.max(0, 1 - Math.abs(wave - reach[i] - 0.18) * 2.6);
			const size = (i === 0 ? 0.36 : i < 7 ? 0.21 : 0.16) * (1 + heat * 0.3);
			balls.setMatrixAt(i, matrix.makeScale(size, size, size).setPosition(...node));
			balls.setColorAt(i, colour.copy(calm).lerp(hit, heat));
		});
		balls.instanceMatrix.needsUpdate = true;
		if (balls.instanceColor) balls.instanceColor.needsUpdate = true;
	};
}

/** ThirdSpace: a neighbourhood where pins appear, gather people and vanish. */
function loadThirdSpace(kit: Kit, m: Materials, parent: THREE.Object3D, x: number): Cargo {
	const y = 1.76;
	kit.box(m.ground, [4.8, 0.22, 2.4], [0, 1.65, 0]);
	kit.box(m.water, [0.62, 0.03, 2.4], [-1.0, y + 0.01, 0]);
	kit.box(m.asphalt, [4.8, 0.03, 0.34], [0, y + 0.02, 0.42]);
	kit.box(m.asphalt, [0.34, 0.03, 2.4], [0.75, y + 0.02, 0]);
	kit.box(m.wood, [0.86, 0.07, 0.44], [-1.0, y + 0.06, 0.42]);
	const house = (hx: number, hz: number, w: number, h: number, d: number, wall: THREE.Material) => {
		kit.box(wall, [w, h, d], [hx, y + h / 2, hz]);
		kit.put(m.roof, new THREE.ConeGeometry(Math.max(w, d) * 0.78, 0.42, 4), [hx, y + h + 0.2, hz], [0, Math.PI / 4, 0]);
		for (const dx of [-w / 4, w / 4]) kit.box(m.lamp, [0.13, 0.2, 0.03], [hx + dx, y + h * 0.55, hz + d / 2 + 0.01]);
	};
	house(1.55, -0.45, 0.85, 0.75, 0.7, m.brick);
	house(-1.95, -0.55, 0.6, 0.95, 0.6, m.cream);
	house(0.15, -0.65, 0.62, 0.6, 0.55, m.cream);
	house(2.05, 0.92, 0.42, 0.5, 0.36, m.rust);
	for (const [tx, tz, s] of [[-2.1, 0.85, 0.9], [-1.75, 1.0, 0.7], [-0.35, 0.95, 0.85], [0.2, 1.0, 0.7], [-0.35, -0.95, 0.8], [2.15, -0.95, 0.7]]) {
		smallTree(kit, m, m.leaf, [tx, y, tz], s);
	}
	for (const [px, pz, shirt] of [[1.25, 0.12, m.hivis], [1.5, 0.16, m.teal], [1.78, 0.1, m.yellow], [-0.05, 0.75, m.rust]] as const) {
		kit.cyl(shirt, 0.055, 0.08, 0.24, [px, y + 0.12, pz], 6);
		kit.put(m.skin, new THREE.IcosahedronGeometry(0.06, 2), [px, y + 0.3, pz]);
	}

	const pins = [[1.5, -0.4, m.hivis, 1.15], [-1.95, -0.5, m.teal, 1.35], [-0.05, 0.8, m.yellow, 0.45]].map(([px, pz, mat, lift]) => {
		const pin = new Kit()
			.put(mat as THREE.Material, new THREE.SphereGeometry(0.36, 14, 10), [0, 0.98, 0])
			.cyl(mat as THREE.Material, 0.31, 0.02, 0.8, [0, 0.42, 0], 14)
			.put(m.paper, new THREE.SphereGeometry(0.17, 12, 8), [0, 1.0, 0.25])
			.build();
		pin.position.set(x + (px as number), y + (lift as number), pz as number);
		parent.add(pin);
		return pin;
	});
	const heights = pins.map((pin) => pin.position.y);
	return (elapsed) =>
		pins.forEach((pin, i) => {
			const life = (elapsed * 0.13 + 0.2 + i * 0.31) % 1;
			const size = Math.min(1, life * 9) * Math.min(1, (1 - life) * 9);
			pin.scale.setScalar(Math.max(0.001, size * (1 + Math.max(0, 0.12 - Math.abs(life - 0.12)) * 1.6)));
			pin.position.y = heights[i] + Math.abs(Math.sin(elapsed * 2 + i)) * 0.14;
			pin.rotation.y = Math.sin(elapsed * 0.7 + i) * 0.4;
		});
}

/** Hairpin: a mountain pass with a car working its way up and back down. */
function loadHairpin(kit: Kit, m: Materials, parent: THREE.Object3D, x: number): Cargo {
	const [y0, rise, z0, run] = [1.56, 3, 1.2, 2.1];
	const profile = new THREE.Shape([new THREE.Vector2(-z0, y0), new THREE.Vector2(run - z0, y0 + rise), new THREE.Vector2(run - z0 + 0.25, y0 + rise * 0.8), new THREE.Vector2(run - z0 + 0.3, y0)]);
	const slope = new THREE.ExtrudeGeometry(profile, { depth: 4.7, bevelEnabled: false });
	// The profile is drawn sideways, then turned so the slope faces the camera.
	kit.put(m.leafDark, slope, [-2.35, 0, 0], [0, Math.PI / 2, 0]);
	const normal = new THREE.Vector3(0, run, rise).normalize();
	const on = (u: number, v: number, lift = 0.05) =>
		new THREE.Vector3(u * 2.1, y0 + v * rise, z0 - v * run).addScaledVector(normal, lift);
	const turns: [number, number][] = [[-1.05, 0.05], [0.2, 0.09], [0.82, 0.14], [0.86, 0.25], [0.2, 0.31], [-0.72, 0.38], [-0.86, 0.5], [-0.2, 0.56], [0.66, 0.62], [0.78, 0.74], [0.2, 0.8], [-0.45, 0.88], [-0.6, 0.97]];
	const road = new THREE.CatmullRomCurve3(turns.map(([u, v]) => on(u, v)));
	const basis = new THREE.Matrix4();
	const frame = (t: number, lift: number, flip = 1) => {
		const forward = road.getTangentAt(t).multiplyScalar(flip);
		const side = new THREE.Vector3().crossVectors(normal, forward).normalize();
		return basis.makeBasis(side, normal, forward).setPosition(road.getPointAt(t).addScaledVector(normal, lift));
	};
	for (let i = 0; i <= 96; i++) {
		kit.add(m.asphalt, new THREE.BoxGeometry(0.36, 0.05, 0.2), frame(i / 96, 0));
		if (i % 3 === 0) kit.add(m.yellow, new THREE.BoxGeometry(0.03, 0.02, 0.1), frame(i / 96, 0.03));
	}
	for (const [u, v] of turns.slice(2, 11)) {
		if (Math.abs(u) < 0.7) continue;
		const post = on(u + Math.sign(u) * 0.12, v, 0.12);
		kit.box(m.paper, [0.05, 0.22, 0.42], [post.x, post.y, post.z], [-0.6, 0, 0]);
	}
	for (const [u, v, s, blossom] of [[-0.95, 0.24, 0.8, 1], [0.05, 0.2, 0.7, 0], [0.98, 0.45, 0.8, 1], [0.1, 0.44, 0.75, 1], [-0.3, 0.7, 0.7, 0], [0.98, 0.88, 0.8, 0], [-0.98, 0.72, 0.85, 1], [0.6, 0.93, 0.7, 1]]) {
		const p = on(u, v, 0);
		smallTree(kit, m, blossom ? m.blossom : m.leaf, [p.x, p.y, p.z], s);
	}
	// A gate at the summit.
	const top = on(-0.6, 0.97, 0);
	for (const dx of [-0.3, 0.3]) kit.beam(m.rust, [top.x + dx, top.y - 0.1, top.z], [top.x + dx, top.y + 0.75, top.z], 0.07);
	kit.box(m.rust, [0.95, 0.09, 0.12], [top.x, top.y + 0.75, top.z]);
	kit.box(m.rust, [0.72, 0.06, 0.08], [top.x, top.y + 0.56, top.z]);

	const car = new Kit()
		.box(m.paper, [0.24, 0.1, 0.5], [0, 0.11, 0])
		.box(m.steelDark, [0.2, 0.1, 0.24], [0, 0.2, -0.03])
		.box(m.rust, [0.25, 0.03, 0.1], [0, 0.18, -0.24])
		.box(m.signal, [0.2, 0.03, 0.02], [0, 0.12, -0.26])
		.box(m.lamp, [0.2, 0.04, 0.02], [0, 0.12, 0.26])
		.build();
	const holder = new THREE.Group();
	holder.position.x = x;
	holder.add(car);
	car.matrixAutoUpdate = false;
	parent.add(holder);
	return (elapsed) => {
		const phase = (elapsed * 0.075 + 0.2) % 2;
		const up = phase < 1;
		const t = THREE.MathUtils.clamp(up ? phase : 2 - phase, 0.005, 0.995);
		car.matrix.copy(frame(t, 0.02, up ? 1 : -1));
		car.matrixWorldNeedsUpdate = true;
	};
}

/** paid-mcp-gate: a robot pays, and the barrier in front of the archive lifts. */
function loadPaidGate(kit: Kit, m: Materials, parent: THREE.Object3D, x: number): Cargo {
	const y = 1.54;
	kit.box(m.wood, [2.7, 2.5, 0.12], [-0.95, y + 1.25, -0.95]);
	for (const sx of [-2.3, 0.4]) kit.box(m.wood, [0.1, 2.5, 0.66], [sx, y + 1.25, -0.66]);
	for (let shelf = 0; shelf < 4; shelf++) {
		kit.box(m.wood, [2.7, 0.08, 0.66], [-0.95, y + 0.06 + shelf * 0.8, -0.66]);
		if (shelf === 3) continue;
		let sx = -2.18;
		for (let i = 0; sx < 0.22; i++) {
			const w = 0.13 + ((i * 7 + shelf * 5) % 4) * 0.035;
			const h = 0.46 + ((i * 5 + shelf * 3) % 4) * 0.06;
			if ((i + shelf * 4) % 9 !== 7) kit.box([m.rust, m.teal, m.paper, m.yellow, m.steel][(i * 3 + shelf) % 5], [w, h, 0.42], [sx + w / 2, y + 0.1 + shelf * 0.8 + h / 2, -0.62]);
			sx += w + 0.02;
		}
	}
	// Barrier post with a coin slot.
	kit.box(m.yellow, [0.42, 1.25, 0.42], [0.72, y + 0.62, 0.72]);
	kit.box(m.steelDark, [0.5, 0.1, 0.5], [0.72, y + 1.28, 0.72]);
	kit.box(m.steelDark, [0.04, 0.22, 0.16], [0.94, y + 0.95, 0.72]);
	kit.box(m.signal, [0.14, 0.14, 0.14], [0.72, y + 1.42, 0.72]);
	kit.box(m.steelDark, [0.12, 0.85, 0.12], [-2.25, y + 0.42, 0.82]);
	// The robot customer.
	const rx = 1.95;
	kit.box(m.teal, [0.62, 0.72, 0.5], [rx, y + 0.92, 0.35]);
	kit.box(m.paper, [0.54, 0.44, 0.46], [rx, y + 1.58, 0.35]);
	kit.box(m.steelDark, [0.44, 0.22, 0.04], [rx, y + 1.6, 0.59]);
	for (const dx of [-0.11, 0.11]) kit.box(m.signalGreen, [0.09, 0.09, 0.03], [rx + dx, y + 1.61, 0.62]);
	kit.beam(m.steelDark, [rx, y + 1.8, 0.35], [rx, y + 2.05, 0.35], 0.05);
	kit.put(m.signal, new THREE.IcosahedronGeometry(0.07, 2), [rx, y + 2.1, 0.35]);
	for (const dx of [-0.17, 0.17]) kit.box(m.steelDark, [0.16, 0.56, 0.22], [rx + dx, y + 0.28, 0.35]);
	kit.beam(m.steelDark, [rx - 0.3, y + 1.15, 0.4], [rx - 0.62, y + 1.0, 0.66], 0.13);
	kit.beam(m.steelDark, [rx + 0.34, y + 1.2, 0.35], [rx + 0.42, y + 0.7, 0.42], 0.13);
	for (const [cx, cz, n] of [[1.3, -0.6, 9], [1.72, -0.75, 14], [2.15, -0.6, 6], [1.5, -0.95, 5]]) {
		for (let i = 0; i < n; i++) kit.cyl(m.gold, 0.19, 0.19, 0.07, [cx + Math.sin(i * 5) * 0.02, y + 0.05 + i * 0.085, cz], 14);
	}

	const arm = new Kit();
	for (let i = 0; i < 8; i++) arm.box(i % 2 ? m.paper : m.rust, [0.37, 0.13, 0.09], [-0.2 - i * 0.36, 0, 0]);
	const pivot = arm.build();
	pivot.position.set(x + 0.62, y + 0.98, 0.98);
	const coin = new Kit().cyl(m.gold, 0.17, 0.17, 0.06, [0, 0, 0], 16, [Math.PI / 2, 0, 0]).build();
	parent.add(pivot, coin);
	const ease = (k: number) => THREE.MathUtils.smoothstep(k, 0, 1);
	return (elapsed) => {
		const t = (elapsed + 2.2) % 6;
		const fly = THREE.MathUtils.clamp(t / 0.9, 0, 1);
		coin.position.set(x + rx - 0.66 - fly * 0.36, y + 1.1 + Math.sin(fly * Math.PI) * 0.75 - fly * 0.12, 0.7);
		coin.rotation.y = elapsed * 7;
		coin.visible = fly < 1;
		pivot.rotation.z = -1.25 * (ease((t - 0.95) / 0.7) - ease((t - 4.4) / 0.9));
	};
}

/** 2LLazy: stacks of job listings and a magnifying glass going through them. */
function loadJobTracker(kit: Kit, m: Materials, parent: THREE.Object3D, x: number): Cargo {
	for (const [px, pz, n, r] of [[-1.75, -0.35, 12, 0.12], [-0.45, 0.2, 17, -0.08], [0.85, -0.3, 9, 0.2], [1.95, 0.1, 5, -0.15]]) {
		for (let i = 0; i < n; i++) {
			const j = Math.sin(i * 7.3 + px) * 0.09;
			const [sx, sy, sz] = [px + j, 1.6 + i * 0.13, pz - j];
			kit.box(i % 5 === 3 ? m.yellow : m.paper, [1.02, 0.11, 1.4], [sx, sy, sz], [0, r + j * 1.6, 0]);
		}
		// The top sheet of each stack has lines of text and a stamp.
		const top = 1.6 + n * 0.13 - 0.06;
		for (let l = 0; l < 5; l++) kit.box(m.steelDark, [l % 2 ? 0.5 : 0.68, 0.012, 0.06], [px - (l % 2 ? 0.09 : 0), top, pz - 0.42 + l * 0.17], [0, r, 0]);
		kit.cyl(px > 0 ? m.rust : m.leaf, 0.13, 0.13, 0.02, [px + 0.28, top, pz + 0.5], 12);
	}
	const glass = new Kit()
		.put(m.rust, new THREE.TorusGeometry(0.72, 0.12, 8, 26), [0, 0, 0])
		.cyl(m.gold, 0.1, 0.1, 0.24, [0.6, -0.6, 0], 10, [0, 0, Math.PI / 4])
		.beam(m.steelDark, [0.66, -0.66, 0], [1.2, -1.2, 0], 0.2)
		.build();
	parent.add(glass);
	return (elapsed) => {
		glass.position.set(x + 0.25 + Math.sin(elapsed * 0.6) * 1.15, 3.35 + Math.sin(elapsed * 1.2) * 0.12, 1.05);
		glass.rotation.z = Math.sin(elapsed * 0.6 + 0.8) * 0.16;
	};
}

/** The works train. Every wagon carries one project, in the order of PROJECTS. */
export function buildTrain(m: Materials, miniature: THREE.Object3D[]) {
	const group = new THREE.Group();
	const kit = new Kit();
	const wheel = (x: number, z: number, r = 0.42) => {
		kit.cyl(m.steelDark, r, r, 0.22, [x, r + 0.32, z], 14, [Math.PI / 2, 0, 0]);
		kit.cyl(m.concrete, r * 0.42, r * 0.42, 0.06, [x, r + 0.32, z + Math.sign(z) * 0.12], 10, [Math.PI / 2, 0, 0]);
	};

	// Locomotive.
	const lx = 6.4;
	kit.box(m.steelDark, [5.2, 0.4, 2.3], [lx, 1.15, 0]);
	kit.box(m.rust, [3, 1.5, 1.7], [lx + 0.9, 2.1, 0]);
	kit.box(m.cream, [3.02, 0.2, 1.73], [lx + 0.9, 2.1, 0]);
	kit.box(m.rust, [1.8, 2.5, 2.2], [lx - 1.5, 2.6, 0]);
	kit.box(m.cream, [1.82, 0.2, 2.23], [lx - 1.5, 2.1, 0]);
	kit.box(m.steelDark, [2.1, 0.22, 2.5], [lx - 1.5, 3.95, 0]);
	kit.box(m.lamp, [1.2, 0.8, 2.26], [lx - 1.5, 3.1, 0]);
	kit.box(m.lamp, [0.1, 0.8, 1.5], [lx - 0.56, 3.15, 0]);
	kit.box(m.yellow, [0.14, 0.5, 1.74], [lx + 2.42, 1.75, 0]);
	kit.box(m.lamp, [0.2, 0.36, 0.36], [lx + 2.44, 2.5, 0]);
	kit.cyl(m.steelDark, 0.2, 0.26, 0.8, [lx + 1.6, 3.2, 0], 10);
	for (let i = 0; i < 5; i++) kit.box(m.steelDark, [0.08, 0.6, 0.04], [lx + 0.2 + i * 0.24, 2.5, 0.87]);
	for (const z of [-1.05, 1.05]) {
		kit.beam(m.yellow, [lx - 0.4, 2.35, z], [lx + 2.4, 2.35, z], 0.06);
		for (const dx of [0.3, 1.35, 2.4]) kit.beam(m.yellow, [lx + dx, 1.35, z], [lx + dx, 2.35, z], 0.06);
	}
	for (const z of [-0.6, 0.6]) kit.cyl(m.steelDark, 0.2, 0.14, 0.4, [lx + 2.75, 1.2, z], 10, [0, 0, Math.PI / 2]);
	for (const dx of [-1.8, -0.6, 0.7, 1.9]) for (const z of [-0.95, 0.95]) wheel(lx + dx, z, 0.48);

	const beds: [THREE.Material, THREE.Material][] = [[m.steelDark, m.rust], [m.steel, m.yellow], [m.rust, m.cream], [m.teal, m.yellow], [m.steel, m.rust], [m.rust, m.yellow]];
	WAGON_X.forEach((x, i) => {
		const [bed, trim] = beds[i];
		kit.box(bed, [5.1, 0.45, 2.5], [x, 1.2, 0]);
		kit.box(trim, [5.14, 0.12, 2.54], [x, 1.48, 0]);
		kit.box(m.steelDark, [1, 0.2, 0.3], [x + 3, 1.05, 0]);
		kit.box(m.steelDark, [3.2, 0.34, 1.5], [x, 0.86, 0]);
		for (let r = 0; r < 7; r++) kit.box(trim, [0.1, 0.3, 0.05], [x - 2.2 + r * 0.733, 1.2, 1.26]);
		for (const dx of [-1.8, -0.9, 0.9, 1.8]) for (const z of [-0.95, 0.95]) wheel(x + dx, z);
	});

	const loaders = [loadBlastRadius, loadThirdSpace, loadHairpin, loadPaidGate, loadJobTracker];
	const cargo = loaders.map((load, i) => {
		kit.place(WAGON_X[i], 0, 0);
		return load(kit, m, group, WAGON_X[i]);
	});
	kit.place(0, 0, 0);
	group.add(kit.build());

	// This portfolio: the whole ironworks again, in miniature.
	const mini = new THREE.Group();
	for (const part of miniature) mini.add(part.clone());
	mini.scale.setScalar(0.08);
	mini.position.set(WAGON_X[5] + 0.48, 1.55, 0);
	group.add(mini);

	group.position.set(0, 0, TRACK_Z);
	return { group, animate: (elapsed: number) => cargo.forEach((move) => move(elapsed)) };
}

/** Everyday life around the works: people, lamps, steel, a level crossing. */
export function buildDetails(m: Materials) {
	const group = new THREE.Group();
	const kit = new Kit();

	for (const x of LAMPS.x) {
		kit.cyl(m.steelDark, 0.07, 0.11, 4.6, [x, 2.3, LAMPS.z], 6);
		kit.beam(m.steelDark, [x, 4.55, LAMPS.z], [x, 4.75, LAMPS.z - 0.8], 0.09);
		kit.box(m.lamp, [0.34, 0.14, 0.6], [x, 4.7, LAMPS.z - 0.9]);
	}

	// Painted lines keep the way through the yard clear.
	const { from, to, near, far } = WALKWAY;
	for (const z of [near, far]) kit.box(m.yellow, [to - from, 0.02, 0.13], [(from + to) / 2, 0.085, z]);
	for (let x = from + 1; x < to; x += 1.8) kit.box(m.paper, [0.5, 0.02, 0.1], [x, 0.085, (near + far) / 2]);

	// Steel coils, hot ingots, barrels and pallets.
	for (const [x, y, z] of [[32.3, 0.85, 5.8], [34.1, 0.85, 5.8], [35.9, 0.85, 5.8], [33.2, 2.35, 5.8], [35, 2.35, 5.8]]) {
		kit.put(m.concrete, new THREE.TorusGeometry(0.58, 0.28, 8, 18), [x, y, z - 0.35]);
		kit.put(m.concrete, new THREE.TorusGeometry(0.58, 0.28, 8, 18), [x, y, z + 0.1]);
	}
	for (let i = 0; i < 5; i++) kit.box(i < 3 ? m.molten : m.rustDark, [0.55, 0.4, 1.7], i < 3 ? [-8.3 + i * 0.95, 0.3, 4.2] : [-7.83 + (i - 3) * 0.95, 0.7, 4.2]);
	for (const [x, z, c] of [[-36, 5.6, 0], [-35.2, 5.9, 1], [-35.7, 6.4, 0], [-34.8, 5.3, 2], [-34.9, 6.7, 1]]) {
		kit.cyl([m.teal, m.yellow, m.rust][c], 0.36, 0.36, 1, [x, 0.55, z], 12);
		kit.cyl(m.steelDark, 0.38, 0.38, 0.06, [x, 0.75, z], 12);
	}
	for (const [x, z, n] of [[-27.5, 7, 3], [-29.6, 7.3, 2], [20.5, 6.8, 3]]) {
		for (let i = 0; i < n; i++) {
			kit.box(m.wood, [1.6, 0.14, 1.4], [x, 0.16 + i * 0.95, z]);
			for (const dx of [-0.4, 0.4]) kit.box(i % 2 ? m.cream : m.steel, [0.72, 0.74, 1.2], [x + dx, 0.6 + i * 0.95, z]);
		}
	}

	// People at work.
	for (const [x, z, turn] of [[2.9, 6.8, -1.3], [-24.5, 6, -0.4], [24.9, 5, 0.9]]) person(kit, m, m.hivis, [x, 0.1, z], turn);
	person(kit, m, m.hivis, [12.4, 11.45, 2.1]);

	// Ladders up the stoves and the furnace frame.
	const ladder = (x: number, z: number, from: number, to: number) => {
		for (const dx of [-0.22, 0.22]) kit.beam(m.steelDark, [x + dx, from, z], [x + dx, to, z], 0.06);
		for (let y = from + 0.3; y < to; y += 0.42) kit.beam(m.steelDark, [x - 0.22, y, z], [x + 0.22, y, z], 0.05);
	};
	ladder(8.9, 2.2, 0.3, 11.4);
	ladder(-3.1, 6.2, 0.1, LEVELS[3]);

	// Level crossing with a lorry waiting for the train.
	const road = 27;
	kit.box(m.asphalt, [5, 0.1, 90], [road, 0.04, 59.6]);
	kit.box(m.asphalt, [5, 0.1, 17], [road, 0.06, 2]);
	kit.box(m.asphalt, [5, 0.36, 4.6], [road, 0.2, TRACK_Z]);
	for (let z = 16.5; z < 60; z += 2.6) kit.box(m.paper, [0.16, 0.02, 1.4], [road, 0.1, z]);
	for (const [sx, z] of [[-3, TRACK_Z + 3.1], [3, TRACK_Z - 3.1]]) {
		kit.cyl(m.paper, 0.09, 0.11, 3.2, [road + sx, 1.6, z], 8);
		for (const r of [0.6, -0.6]) kit.box(m.rust, [1.3, 0.2, 0.06], [road + sx, 2.95, z + 0.12], [0, 0, r]);
		kit.box(m.steelDark, [0.9, 0.42, 0.12], [road + sx, 2.25, z + 0.08]);
		for (const dx of [-0.22, 0.22]) kit.cyl(m.signal, 0.13, 0.13, 0.06, [road + sx + dx, 2.25, z + 0.17], 12, [Math.PI / 2, 0, 0]);
	}
	const [tx, tz] = [road + 1.2, 1];
	kit.box(m.teal, [2, 1.9, 1.7], [tx, 1.6, tz - 2.6]);
	kit.box(m.lamp, [1.7, 0.7, 0.06], [tx, 2, tz - 3.47]);
	kit.box(m.lamp, [2.04, 0.6, 0.8], [tx, 2, tz - 2.8]);
	kit.box(m.cream, [2.2, 2.5, 4.6], [tx, 2.05, tz + 0.7]);
	kit.box(m.rust, [2.24, 0.3, 4.64], [tx, 1.6, tz + 0.7]);
	for (const dx of [-0.95, 0.95]) for (const dz of [-2.5, 0.9, 2]) kit.cyl(m.asphalt, 0.48, 0.48, 0.34, [tx + dx, 0.5, tz + dz], 14, [0, 0, Math.PI / 2]);
	group.add(kit.build());

	// Meadow in front of the rails.
	const random = seeded(29);
	const scatter = (geo: THREE.BufferGeometry, mat: THREE.Material, count: number, size: number) => {
		const mesh = new THREE.InstancedMesh(geo, mat, count);
		const matrix = new THREE.Matrix4();
		for (let i = 0; i < count; ) {
			const x = (random() - 0.5) * 88;
			const z = 15 + random() ** 1.3 * 17;
			if (Math.abs(x - road) < 3.4) continue;
			const s = size * (0.6 + random() * 0.8);
			mesh.setMatrixAt(i++, matrix.makeRotationY(random() * 6).scale(new THREE.Vector3(s, s, s)).setPosition(x, 0, z));
		}
		group.add(mesh);
	};
	const tuft = new Kit();
	for (const [dx, dz, lean] of [[0, 0, 0], [0.12, 0.04, -0.3], [-0.11, 0.05, 0.3]]) tuft.put(m.leaf, new THREE.ConeGeometry(0.07, 0.55, 3), [dx, 0.26, dz], [0, 0, lean]);
	scatter((tuft.build().children[0] as THREE.Mesh).geometry, m.leaf, 480, 1);
	const flower = () => new THREE.IcosahedronGeometry(0.12, 1).translate(0, 0.42, 0);
	scatter(flower(), m.yellow, 110, 1);
	scatter(flower(), m.paper, 85, 0.9);
	scatter(flower(), m.blossom, 65, 0.9);
	return group;
}

export interface Scenery {
	trees: THREE.Texture;
	grass: THREE.Texture;
	yard: THREE.Texture;
}

/** Ground, rails, halls and trees. Everything further away is painted on its walls. */
export function buildSurroundings(m: Materials, art: Scenery) {
	const group = new THREE.Group();
	const kit = new Kit();

	const floor = (size: [number, number], at: V3, texture: THREE.Texture, tile: number) => {
		texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
		texture.repeat.set(size[0] / tile, size[1] / tile);
		texture.anisotropy = 8;
		const mesh = new THREE.Mesh(new THREE.PlaneGeometry(...size).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: texture, color: "#d3d6c4" }));
		mesh.position.set(...at);
		mesh.receiveShadow = true;
		group.add(mesh);
	};
	const width = BOX.right - BOX.left;
	floor([400, 400], [0, 0, 60], art.grass, 18);
	floor([width, 10.4 - BOX.back], [0, 0.07, (10.4 + BOX.back) / 2], art.yard, 18);

	const track = WALLS.right - WALLS.left;
	// Fence along the front edge and a pipe bridge across the back of the yard.
	for (let x = BOX.left + 1; x < BOX.right; x += 2.4) if (Math.abs(x - 27) > 3) kit.box(m.wood, [0.14, 0.8, 0.14], [x, 0.4, BOX.front - 0.25]);
	kit.box(m.wood, [61, 0.1, 0.07], [-7, 0.62, BOX.front - 0.25]);
	kit.box(m.wood, [7, 0.1, 0.07], [34, 0.62, BOX.front - 0.25]);
	for (const [z, y] of [[-8.6, 5.4], [-9.3, 5.4]]) kit.pipe(z === -8.6 ? m.yellow : m.concrete, [[-19.5, y, z], [0, y, z], [19.5, y, z]], 0.3, 24, 10);
	for (const x of [-18.5, -4.5, 6, 19]) {
		kit.beam(m.steel, [x, 0, -8.95], [x, 5, -8.95], 0.28);
		kit.box(m.steel, [0.3, 0.24, 1.8], [x, 5, -8.95]);
	}
	kit.put(m.coal, new THREE.ConeGeometry(2.7, 2.2, 9), [0.5, 1.1, -10.4]);

	kit.box(m.gravel, [track, 0.24, 4.2], [0, 0.06, TRACK_Z]);
	for (const z of [-0.95, 0.95]) kit.box(m.steelDark, [track, 0.16, 0.16], [0, 0.32, TRACK_Z + z]);
	for (let x = WALLS.left + 0.6; x < WALLS.right; x += 1.35) kit.box(m.wood, [0.42, 0.12, 3], [x, 0.22, TRACK_Z]);

	// Gasholder, today a concert hall.
	kit.cyl(m.steel, 5.4, 5.4, 7.6, [-12.5, 3.8, -14], 30);
	kit.lathe(m.steelDark, [[5.5, 7.6], [5, 8.6], [3, 9.6], [0, 10]], [-12.5, 0, -14], 30);
	for (let i = 0; i < 15; i++) {
		const a = (i / 15) * Math.PI * 2;
		kit.beam(m.steelDark, [-12.5 + Math.cos(a) * 5.5, 0, -14 + Math.sin(a) * 5.5], [-12.5 + Math.cos(a) * 5.5, 8, -14 + Math.sin(a) * 5.5], 0.28);
	}
	for (let i = 0; i < 9; i++) {
		const a = 0.35 + (i / 9) * 2.5;
		kit.box(m.lamp, [0.8, 1.7, 0.2], [-12.5 + Math.cos(a) * 5.45, 2.2, -14 + Math.sin(a) * 5.45], [0, Math.PI / 2 - a, 0]);
	}

	// Rolling mill with a sawtooth roof.
	const hall = (x: number, z: number, bays: number) => {
		kit.box(m.brick, [bays * 4.2, 4.6, 9], [x, 2.3, z]);
		for (let i = 0; i < bays; i++) {
			const bx = x - (bays * 4.2) / 2 + i * 4.2 + 2.1;
			kit.beam(m.roof, [bx - 2.1, 4.6, z], [bx - 2.1, 7, z], 0.2);
			kit.box(m.roof, [4.9, 0.25, 9.3], [bx, 5.75, z], [0, 0, -0.52]);
			kit.box(m.lamp, [0.14, 1.9, 8.4], [bx - 2, 5.65, z]);
			for (const dx of [-0.9, 0.9]) kit.box(m.lamp, [1, 2, 0.12], [bx + dx, 2.4, z + 4.54]);
		}
	};
	hall(28.5, -14.5, 4);
	hall(-28.5, -14.5, 4);
	for (const [x, z, h] of [[3, -16, 27], [10, -16.5, 31], [17.4, -16, 26], [-4, -17, 24]]) {
		kit.cyl(m.brick, 0.85, 1.5, h, [x, h / 2, z], 14);
		kit.cyl(m.paper, 0.95, 1, 1.4, [x, h - 3, z], 14);
	}

	group.add(kit.build());

	// Painted trees, kept clear of the works and always turned to the camera.
	const random = seeded(11);
	const leaves = new THREE.MeshLambertMaterial({ map: art.trees, color: "#b4c49c", alphaTest: 0.5, side: THREE.DoubleSide });
	const spots: [number, number, number][][] = [[], [], [], []];
	// Along the side walls, and wherever the back of the yard has a gap.
	const line: [number, number][] = [[-19.4, -19.4], [-7.6, -19.6], [-1, -19.8], [6.6, -19.6], [13.6, -19.7], [19.2, -19.4]];
	for (const x of [BOX.left + 2.6, BOX.right - 2.6]) for (const z of [-8.4, -5.6, 8.8]) line.push([x, z]);
	line.push([BOX.left + 3.6, 15.8], [BOX.left + 4, 18.6]);
	line.push([BOX.right - 1.8, 3], [BOX.right - 2.6, 0], [BOX.right - 1.6, -2.8]);
	// A belt of trees on both sides, outside the fence.
	for (let i = 0; i < 30; i++) {
		const [x, z] = [(i % 2 ? 1 : -1) * (40.5 + random() * 6), -17 + i * 1.55 + random() * 2];
		// Keep the rails clear.
		if (Math.abs(z - TRACK_Z) > 2.6) line.push([x, z]);
	}
	line.forEach(([x, z], i) => spots[i % 4].push([x + (random() - 0.5), z, 6 + random() * 3.4]));
	// Trees behind the meadow would block the opening view, so they are only there on foot.
	const front = new THREE.Group();
	group.add(front);
	const cards = [...spots, ...[0, 1, 2, 3].map((v) => Array.from({ length: 7 }, (_, i): [number, number, number] => [-46 + (i * 4 + v) * 3.4 + random() * 2, 34 + random() * 7, 7 + random() * 4]))].map((places, slot) => {
		const variant = slot % 4;
		const card = new THREE.PlaneGeometry(1, 1).translate(0, 0.485, 0);
		const uv = card.attributes.uv;
		for (let i = 0; i < 4; i++) {
			uv.setX(i, (uv.getX(i) + variant) / 4);
			card.attributes.normal.setXYZ(i, -0.2, 0.75, 0.6);
		}
		const mesh = new THREE.InstancedMesh(card, leaves, places.length);
		const matrix = new THREE.Matrix4();
		places.forEach(([x, z, size], i) => mesh.setMatrixAt(i, matrix.makeScale(size, size, size).setPosition(x, 0, z)));
		mesh.castShadow = slot < 4;
		mesh.frustumCulled = false;
		(slot < 4 ? group : front).add(mesh);
		return card.attributes.position;
	});
	/** Every tree shares one card shape, so turning them all is four corners each. */
	const faceCamera = (azimuth: number) => {
		for (const corners of cards) {
			for (let i = 0; i < 4; i++) {
				const side = i % 2 ? 0.5 : -0.5;
				corners.setX(i, side * Math.cos(azimuth));
				corners.setZ(i, -side * Math.sin(azimuth));
			}
			corners.needsUpdate = true;
		}
	};
	return { group, front, faceCamera };
}
