import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export type V3 = readonly [number, number, number];

const UP = new THREE.Vector3(0, 1, 0);
const ONE = new THREE.Vector3(1, 1, 1);

/**
 * Collects simple shapes and merges them into one mesh per material, so a
 * structure made of hundreds of beams costs only a handful of draw calls.
 */
export class Kit {
	private frame = new THREE.Matrix4();
	private parts = new Map<THREE.Material, THREE.BufferGeometry[]>();

	add(mat: THREE.Material, geo: THREE.BufferGeometry, matrix: THREE.Matrix4) {
		const flat = geo.index ? geo.toNonIndexed() : geo;
		flat.deleteAttribute("uv");
		flat.applyMatrix4(matrix).applyMatrix4(this.frame);
		const list = this.parts.get(mat);
		if (list) list.push(flat);
		else this.parts.set(mat, [flat]);
		return this;
	}

	/** Moves and turns the origin for everything added after this. */
	place(x: number, y: number, z: number, turn = 0) {
		this.frame.makeRotationY(turn).setPosition(x, y, z);
	}

	put(mat: THREE.Material, geo: THREE.BufferGeometry, pos: V3 = [0, 0, 0], rot: V3 = [0, 0, 0]) {
		const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot));
		return this.add(mat, geo, new THREE.Matrix4().compose(new THREE.Vector3(...pos), q, ONE));
	}

	box(mat: THREE.Material, size: V3, pos: V3, rot?: V3) {
		return this.put(mat, new THREE.BoxGeometry(...size), pos, rot);
	}

	cyl(mat: THREE.Material, top: number, bottom: number, height: number, pos: V3, sides = 16, rot?: V3) {
		return this.put(mat, new THREE.CylinderGeometry(top, bottom, height, sides), pos, rot);
	}

	/** A square bar running between two points. */
	beam(mat: THREE.Material, a: V3, b: V3, thickness: number) {
		const from = new THREE.Vector3(...a);
		const to = new THREE.Vector3(...b);
		const dir = to.clone().sub(from);
		const length = dir.length();
		const q = new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize());
		const mid = from.add(to).multiplyScalar(0.5);
		return this.add(
			mat,
			new THREE.BoxGeometry(thickness, length, thickness),
			new THREE.Matrix4().compose(mid, q, ONE),
		);
	}

	pipe(mat: THREE.Material, points: V3[], radius: number, segments = 28, sides = 10) {
		const curve = new THREE.CatmullRomCurve3(
			points.map((p) => new THREE.Vector3(...p)),
			false,
			"catmullrom",
			0.35,
		);
		return this.put(mat, new THREE.TubeGeometry(curve, segments, radius, sides, false));
	}

	lathe(mat: THREE.Material, profile: [number, number][], pos: V3, sides = 20) {
		const points = profile.map(([r, y]) => new THREE.Vector2(r, y));
		return this.put(mat, new THREE.LatheGeometry(points, sides), pos);
	}

	build(shadows = true) {
		const group = new THREE.Group();
		for (const [mat, geos] of this.parts) {
			const mesh = new THREE.Mesh(mergeGeometries(geos), mat);
			mesh.castShadow = shadows;
			mesh.receiveShadow = shadows;
			group.add(mesh);
			geos.forEach((g) => g.dispose());
		}
		this.parts.clear();
		return group;
	}
}

const paint = (color: string, extra: THREE.MeshStandardMaterialParameters = {}) =>
	new THREE.MeshStandardMaterial({ color, roughness: 0.82, metalness: 0.05, flatShading: true, ...extra });

const glow = (color: string, strength: number) =>
	new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(strength) });

export const createMaterials = () => ({
	rust: paint("#a63f28"),
	rustDark: paint("#74301f"),
	steel: paint("#3b6270", { metalness: 0.2, roughness: 0.6 }),
	steelDark: paint("#213a44", { metalness: 0.2, roughness: 0.6 }),
	yellow: paint("#eba921"),
	cream: paint("#efdfbd", { flatShading: false }),
	brick: paint("#b3563f"),
	roof: paint("#41505a"),
	concrete: paint("#a7a598"),
	ground: paint("#8c9b62", { roughness: 1 }),
	gravel: paint("#867d6e", { roughness: 1 }),
	leaf: paint("#5f7f45", { roughness: 1 }),
	leafDark: paint("#466a42", { roughness: 1 }),
	wood: paint("#8b5e3c"),
	paper: paint("#f7f2e6"),
	coal: paint("#1d2226", { roughness: 0.7 }),
	signalRed: paint("#c9302a"),
	markerGlow: glow("#ffc832", 1.05),
	smoke: paint("#f7f3ea", { roughness: 1, flatShading: false }),
	denim: paint("#2f4468"),
	jacket: paint("#2468b8"),
	fur: paint("#26262c", { flatShading: false }),
	water: paint("#4d9dba", { roughness: 0.4 }),
	asphalt: paint("#3c4348"),
	blossom: paint("#eda3b1", { roughness: 1 }),
	skin: paint("#e0a987"),
	hivis: paint("#f2701d"),
	gold: paint("#f0b429", { metalness: 0.35, roughness: 0.4 }),
	teal: paint("#1f8f8a"),
	/** Windows and lamps: dark glass by day, lit at night. */
	lamp: paint("#35505c", { emissive: "#ffc56b", emissiveIntensity: 0 }),
	molten: glow("#ff6a00", 1),
	signal: glow("#ff3b2a", 1),
	screen: glow("#24465c", 1),
	codeA: glow("#58c7e8", 1),
	codeB: glow("#ffb547", 1),
	codeC: glow("#7fe0a8", 1),
	heart: glow("#ff5f7e", 1.1),
	signalGreen: glow("#4fe3a1", 1.1),
});

export type Materials = ReturnType<typeof createMaterials>;

/** Critically damped spring: eases in and out, and can be retargeted mid-flight. */
export class Smooth {
	private velocity = 0;
	value: number;
	time: number;

	constructor(value: number, time: number) {
		this.value = value;
		this.time = time;
	}

	to(target: number, dt: number) {
		const omega = 2 / this.time;
		const x = omega * dt;
		const decay = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
		const change = this.value - target;
		const temp = (this.velocity + omega * change) * dt;
		this.velocity = (this.velocity - omega * temp) * decay;
		this.value = target + (change + temp) * decay;
		return this.value;
	}

	set(value: number) {
		this.value = value;
		this.velocity = 0;
	}
}
