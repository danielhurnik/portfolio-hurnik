import * as THREE from "three";
import { Kit, type Materials } from "./kit";
import type { Section } from "./world";

export type SignNames = Record<Section, string>;
export type SignLanguage = "en" | "cs";

/** Where to walk for each section: the lift, the train, the stoves and the phone box. */
const GOALS: Record<Section, [x: number, z: number]> = {
	experience: [5.45, 7],
	projects: [2, 15.5],
	skills: [15.8, 7],
	contact: [-18.4, 6.5],
};
/** Ways around the train, which can't be walked through. */
const EAST: [number, number] = [27, 11];
const WEST: [number, number] = [-24.5, 12.5];

interface Post {
	at: [x: number, z: number];
	/** Goals that are reached by another way than straight ahead. */
	via?: Partial<Record<Section, [number, number]>>;
}

/** Signposts stand wherever the way splits. */
export const POSTS: Post[] = [
	{ at: [19.7, 14.9], via: { experience: EAST, skills: EAST, contact: WEST } },
	{ at: [8.9, 10.2], via: { projects: [-1, 11.5], contact: [-1, 9] } },
	{ at: [-12.2, 10.2], via: { projects: [-6, 11.5] } },
	{ at: [-22.3, 16], via: { experience: WEST, contact: WEST, skills: WEST } },
	{ at: [6.6, -7.4], via: { experience: [8, -3], projects: [26, -4], skills: [26, -6], contact: [-6, -10] } },
];

const ORDER: Section[] = ["experience", "projects", "skills", "contact"];
const LENGTH = 1.9;
const HEIGHT = 0.4;
const TIP = 0.28;
const ROW = 128;

/** All names in both languages on one picture: a row per section, a column per language. */
function paintNames(names: Record<SignLanguage, SignNames>) {
	const canvas = document.createElement("canvas");
	canvas.width = 1024;
	canvas.height = ROW * ORDER.length;
	const pen = canvas.getContext("2d")!;
	const draw = () => {
		pen.fillStyle = "#fbf5e2";
		pen.fillRect(0, 0, canvas.width, canvas.height);
		pen.fillStyle = "#10222b";
		pen.textAlign = "center";
		pen.textBaseline = "middle";
		pen.font = '800 66px Archivo, "Segoe UI", Arial, sans-serif';
		(["en", "cs"] as const).forEach((language, column) =>
			ORDER.forEach((section, row) => pen.fillText(names[language][section], column * 512 + 256, (row + 0.53) * ROW, 370)),
		);
	};
	draw();
	const texture = new THREE.CanvasTexture(canvas);
	texture.colorSpace = THREE.SRGBColorSpace;
	texture.anisotropy = 8;
	// The site's own typeface may still be on its way.
	document.fonts?.load('800 66px Archivo', "Žk").then(() => {
		draw();
		texture.needsUpdate = true;
	}).catch(() => undefined);
	return texture;
}

/** Fingerposts that show the way on foot, readable from both sides. */
export function createSignposts(m: Materials, names: Record<SignLanguage, SignNames>) {
	const kit = new Kit();
	const texture = paintNames(names);
	const material = new THREE.MeshBasicMaterial({ map: texture });
	const [day, dark] = [new THREE.Color("#f4ecd8"), new THREE.Color("#a89a7c")];
	const positions: number[] = [];
	const normals: number[] = [];
	const uvs: number[] = [];

	const outline: [number, number][] = [[0, -HEIGHT / 2], [LENGTH - TIP, -HEIGHT / 2], [LENGTH, 0], [LENGTH - TIP, HEIGHT / 2], [0, HEIGHT / 2]];
	const shape = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
	for (const { at: [x, z], via } of POSTS) {
		kit.place(x, 0, z);
		kit.cyl(m.concrete, 0.24, 0.3, 0.24, [0, 0.12, 0], 8);
		kit.cyl(m.steelDark, 0.075, 0.09, 3.4, [0, 1.7, 0], 8);
		kit.put(m.signalRed, new THREE.SphereGeometry(0.13, 8, 6), [0, 3.45, 0]);
		ORDER.forEach((section, row) => {
			const goal = via?.[section] ?? GOALS[section];
			const turn = Math.atan2(-(goal[1] - z), goal[0] - x);
			const y = 3.12 - row * 0.45;
			kit.place(x, y, z, turn);
			kit.put(m.steelDark, new THREE.ExtrudeGeometry(shape, { depth: 0.06, bevelEnabled: false }), [0, 0, -0.03]);
			const frame = new THREE.Matrix4().makeRotationY(turn).setPosition(x, y, z);
			for (const side of [1, -1]) {
				const normal = new THREE.Vector3(0, 0, side).transformDirection(frame);
				for (let i = 1; i < outline.length - 1; i++) {
					for (const corner of side > 0 ? [0, i, i + 1] : [0, i + 1, i]) {
						const [px, py] = outline[corner];
						positions.push(...new THREE.Vector3(px, py * 0.88, side * 0.034).applyMatrix4(frame).toArray());
						normals.push(...normal.toArray());
						const along = side > 0 ? px / LENGTH : 1 - px / LENGTH;
						uvs.push(along / 2, 1 - (row + 0.5 - (py / HEIGHT) * 0.96) / ORDER.length);
					}
				}
			}
		});
	}
	const group = kit.build();
	const faces = new THREE.BufferGeometry();
	faces.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
	faces.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
	faces.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
	group.add(new THREE.Mesh(faces, material));

	return {
		group,
		setLanguage(language: SignLanguage) {
			texture.offset.x = language === "cs" ? 0.5 : 0;
		},
		/** Lamps don't touch the boards, so the names stay readable however close one is. */
		setNight(k: number) {
			material.color.copy(day).lerp(dark, k);
		},
	};
}

/** For keeping people from walking through the posts. */
export const POST_COLLIDERS = POSTS.map(({ at: [x, z] }): [number, number, number] => [x, z, 0.2]);
