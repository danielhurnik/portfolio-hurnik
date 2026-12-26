import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { Kit, type Materials } from "./kit";

/** Where a desk stands on its floor: x, y, z and the way it is turned. */
export type Desk = [x: number, y: number, z: number, turn: number];

const TOP = 0.99;
const RADIUS = 0.062;

/** The print of a can, unrolled. It is there twice, so one side always faces the visitor. */
function paintCan(front: (pen: CanvasRenderingContext2D) => void) {
	const canvas = document.createElement("canvas");
	canvas.width = 512;
	canvas.height = 320;
	const pen = canvas.getContext("2d")!;
	pen.fillStyle = "#14161a";
	pen.fillRect(0, 0, 512, 320);
	pen.textAlign = "center";
	pen.textBaseline = "middle";
	for (const x of [128, 384]) {
		pen.setTransform(1, 0, 0, 1, x, 160);
		front(pen);
	}
	const texture = new THREE.CanvasTexture(canvas);
	texture.colorSpace = THREE.SRGBColorSpace;
	texture.anisotropy = 8;
	return new THREE.MeshStandardMaterial({ map: texture, roughness: 0.35, metalness: 0.25 });
}

/** Three scratches in green. */
const scratches = (pen: CanvasRenderingContext2D) => {
	pen.fillStyle = "#8be321";
	for (const [x, long] of [[-46, 0.86], [0, 1], [46, 0.8]]) {
		pen.beginPath();
		pen.moveTo(x - 17, -118);
		pen.lineTo(x + 15, -104);
		pen.lineTo(x + 9, -30);
		pen.lineTo(x + 19, -14);
		pen.lineTo(x + 2, 112 * long);
		pen.lineTo(x - 7, 18);
		pen.lineTo(x - 15, 2);
		pen.closePath();
		pen.fill();
	}
	pen.fillStyle = "#f4f6f2";
	pen.font = '800 25px Archivo, "Segoe UI", Arial, sans-serif';
	pen.fillText("ENERGY", 0, 136);
};

const cola = (pen: CanvasRenderingContext2D) => {
	pen.fillStyle = "#e3141e";
	pen.fillRect(-128, -128, 256, 12);
	pen.fillRect(-128, 116, 256, 12);
	pen.font = 'italic 700 104px Georgia, "Times New Roman", serif';
	pen.fillText("cola", 0, -26);
	pen.fillStyle = "#f6f4f0";
	pen.font = '800 50px Archivo, "Segoe UI", Arial, sans-serif';
	pen.fillText("ZERO", 0, 66);
};

/** What kept Daniel going at each job. `desks` are listed from the top floor down. */
export function buildDrinks(m: Materials, desks: Desk[]) {
	const group = new THREE.Group();
	const kit = new Kit();
	const metal = new THREE.MeshStandardMaterial({ color: "#c3c9cd", roughness: 0.35, metalness: 0.45 });

	const cans = (level: number, material: THREE.Material, height: number, places: { x: number; z: number; turn: number; empty?: boolean }[]) => {
		const [dx, dy, dz, facing] = desks[level];
		const desk = new THREE.Matrix4().makeRotationY(facing).setPosition(dx, dy, dz);
		kit.place(0, 0, 0);
		const prints: THREE.BufferGeometry[] = [];
		for (const { x, z, turn, empty } of places) {
			// Empty ones lie on the floor.
			const pose = new THREE.Matrix4().makeRotationFromEuler(empty ? new THREE.Euler(Math.PI / 2, 0, turn, "YXZ") : new THREE.Euler(0, turn - Math.PI / 2, 0));
			if (empty) pose.premultiply(new THREE.Matrix4().makeRotationY(turn * 1.7));
			pose.setPosition(x, empty ? RADIUS : TOP + height / 2, z).premultiply(desk);
			prints.push(new THREE.CylinderGeometry(RADIUS, RADIUS, height * 0.84, 28, 1, true).applyMatrix4(pose));
			for (const side of [1, -1]) {
				const [outer, inner] = [RADIUS, RADIUS * 0.82];
				kit.add(metal, new THREE.CylinderGeometry(side > 0 ? inner : outer, side > 0 ? outer : inner, height * 0.08, 28).translate(0, side * height * 0.46, 0), pose);
			}
			kit.add(m.coal, new THREE.CylinderGeometry(RADIUS * 0.3, RADIUS * 0.3, 0.003, 14).scale(1, 1, 0.75).translate(0, height * 0.501, RADIUS * 0.38), pose);
			kit.add(metal, new THREE.CylinderGeometry(RADIUS * 0.26, RADIUS * 0.26, 0.007, 14).scale(0.8, 1, 1.3).translate(0, height * 0.505, -RADIUS * 0.12), pose);
		}
		const mesh = new THREE.Mesh(mergeGeometries(prints), material);
		mesh.castShadow = mesh.receiveShadow = true;
		group.add(mesh);
	};

	// ITIXO runs on cola without sugar.
	cans(0, paintCan(cola), 0.235, [
		{ x: 0.77, z: 0, turn: 0.1 },
		{ x: -0.46, z: 0.2, turn: 0.2 },
		{ x: -0.62, z: 0.06, turn: -0.4 },
		{ x: -1.02, z: 0.3, turn: 0.5, empty: true },
		{ x: -1.12, z: 0.02, turn: 2.1, empty: true },
	]);

	// Webdevel ran on energy drinks.
	cans(3, paintCan(scratches), 0.3, [
		{ x: 0.72, z: -0.02, turn: 0.1 },
		{ x: 0.6, z: -0.16, turn: -0.4 },
		{ x: -0.42, z: 0.16, turn: 0.4 },
		{ x: -0.98, z: 0.28, turn: 0.4, empty: true },
		{ x: -1.1, z: -0.04, turn: 1.9, empty: true },
	]);

	// First Information Systems ran on coffee: one fresh cup and the ones before it.
	const [x, y, z, turn] = desks[2];
	kit.place(x, y, z, turn);
	const [cupX, cupZ] = [0.85, 0.1];
	kit.lathe(m.paper, [[0, 0.004], [0.075, 0.004], [0.135, 0.022], [0.135, 0.028], [0.07, 0.012], [0, 0.012]], [cupX, TOP, cupZ]);
	kit.lathe(m.paper, [[0, 0.012], [0.05, 0.012], [0.07, 0.05], [0.078, 0.14], [0.07, 0.14], [0.062, 0.06], [0, 0.05]], [cupX, TOP, cupZ]);
	kit.put(m.paper, new THREE.TorusGeometry(0.038, 0.011, 10, 24), [cupX + 0.095, TOP + 0.082, cupZ + 0.02], [0, -0.2, 0]);
	kit.cyl(m.wood, 0.071, 0.071, 0.006, [cupX, TOP + 0.121, cupZ], 28);
	const paperCup = (px: number, pz: number, stack: number) => {
		for (let i = 0; i < stack; i++) kit.cyl(m.paper, 0.066, 0.05, 0.17, [px, TOP + 0.085 + i * 0.032, pz], 24);
		kit.cyl(m.rust, 0.0625, 0.0565, 0.075, [px, TOP + 0.09, pz], 24);
		kit.cyl(m.coal, 0.057, 0.057, 0.004, [px, TOP + 0.171 + (stack - 1) * 0.032, pz], 24);
	};
	paperCup(-0.56, 0.16, 4);
	paperCup(-0.76, 0.06, 1);
	kit.place(0, 0, 0);
	group.add(kit.build());

	const cup = new THREE.Vector3(cupX, TOP + 0.15, cupZ).applyAxisAngle(new THREE.Vector3(0, 1, 0), turn).add(new THREE.Vector3(x, y, z));
	const haze = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.16, depthWrite: false });
	const steam = Array.from({ length: 7 }, () => {
		const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(0.036, 2), haze);
		group.add(puff);
		return puff;
	});

	return {
		group,
		update(elapsed: number) {
			steam.forEach((puff, i) => {
				const age = (elapsed * 0.22 + i / steam.length) % 1;
				puff.position.set(cup.x + Math.sin(age * 7 - elapsed * 0.8) * 0.02 * age, cup.y + age * 0.3, cup.z + Math.cos(age * 6 - elapsed * 0.6) * 0.016 * age);
				const size = Math.sin(Math.sqrt(age) * Math.PI);
				puff.scale.set(size, size * 1.7, size);
			});
		},
	};
}
