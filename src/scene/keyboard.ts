import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { Kit, type Materials } from "./kit";

/** The size of one key. Everything below is counted in keys, from the top left corner of Esc. */
const U = 0.04;
const [WIDE, DEEP] = [16.25, 6.55];
const RIM = 0.4;
const CASE = 0.034;
const CAP = 0.021;
/** How much narrower the top of a key is than its foot, on each side. */
const SLOPE = 0.14;

type Key = { x: number; y: number; w: number; label: string; tinted: boolean };

/** Daniel's own keyboard, an Epomaker EP75. */
const KEYS: Key[] = (() => {
	const keys: Key[] = [];
	const row = (x: number, y: number, tinted: boolean, labels: string[], widths: number[] = []) => {
		labels.forEach((label, i) => {
			const w = widths[i] ?? 1;
			keys.push({ x, y, w, label, tinted });
			x += w;
		});
	};
	row(0, 0, true, ["ESC"]);
	row(2, 0, false, ["F1", "F2", "F3", "F4"]);
	row(6.5, 0, true, ["F5", "F6", "F7", "F8"]);
	row(11, 0, false, ["F9", "F10", "F11", "F12"]);
	row(15.25, 0, true, ["DEL"]);
	row(0, 1.3, false, ["~\n`", "!\n1", "@\n2", "#\n3", "$\n4", "%\n5", "^\n6", "&\n7", "*\n8", "(\n9", ")\n0", "_\n-", "+\n="]);
	row(13, 1.3, true, ["BACKSPACE"], [2]);
	row(0, 2.3, true, ["TAB"], [1.5]);
	row(1.5, 2.3, false, [..."QWERTYUIOP", "{\n[", "}\n]", "|\n\\"], [...Array<number>(12).fill(1), 1.5]);
	row(0, 3.3, true, ["CAPS LOCK"], [1.75]);
	row(1.75, 3.3, false, [..."ASDFGHJKL", ":\n;", "\"\n'"]);
	row(12.75, 3.3, true, ["ENTER"], [2.25]);
	row(0, 4.3, true, ["SHIFT"], [2.25]);
	row(2.25, 4.3, false, [..."ZXCVBNM", "<\n,", ">\n.", "?\n/"]);
	row(12.25, 4.3, true, ["SHIFT"], [1.75]);
	row(0, 5.3, true, ["CTRL", "WIN", "ALT"], [1.25, 1.25, 1.25]);
	row(3.75, 5.3, false, [""], [6.25]);
	row(10, 5.3, true, ["ALT", "FN", "CTRL"]);
	["HOME", "END", "PGUP", "PGDN"].forEach((label, i) => row(15.25, 1.3 + i, true, [label]));
	row(14.25, 4.55, true, ["▲"]);
	row(13.25, 5.55, true, ["◀", "▼", "▶"]);
	return keys;
})();

/** The tops of the keys with their lettering, seen from above. */
function paintTops() {
	const px = 88;
	const canvas = document.createElement("canvas");
	canvas.width = WIDE * px;
	canvas.height = DEEP * px;
	const pen = canvas.getContext("2d")!;
	const draw = () => {
		pen.textAlign = "center";
		pen.textBaseline = "middle";
		for (const { x, y, w, label, tinted } of KEYS) {
			const [left, top, width] = [x * px, y * px, w * px];
			// The keys are hollowed a little, so the light collects at the far side.
			const shade = pen.createLinearGradient(0, top, 0, top + px);
			shade.addColorStop(0.1, tinted ? "#6d8fa6" : "#e6e1de");
			shade.addColorStop(0.9, tinted ? "#86a8bd" : "#f8f5f2");
			pen.fillStyle = shade;
			pen.fillRect(left, top, width, px);
			pen.fillStyle = tinted ? "#f6f8f9" : "#6590bd";
			const lines = label.split("\n");
			const size = lines.length > 1 ? 23 : label.length === 1 ? 38 : label.length > 3 && w < 1.2 ? 18 : 21;
			pen.font = `600 ${size}px Archivo, "Segoe UI", Arial, sans-serif`;
			lines.forEach((line, i) => pen.fillText(line, left + width / 2, top + px * (0.5 + (i - (lines.length - 1) / 2) * 0.27), width * 0.72));
		}
	};
	draw();
	const texture = new THREE.CanvasTexture(canvas);
	texture.colorSpace = THREE.SRGBColorSpace;
	texture.anisotropy = 8;
	document.fonts?.load("600 40px Archivo", "Q").then(() => {
		draw();
		texture.needsUpdate = true;
	}).catch(() => undefined);
	return texture;
}

/** The sides of a key: a box without top and bottom that gets narrower towards the top. */
function capSides(w: number) {
	const [a, b] = [(w / 2 - 0.03) * U, (0.5 - 0.03) * U];
	const slope = SLOPE * U;
	const [c, d] = [a - slope, b - slope];
	const foot = [[-a, -b], [a, -b], [a, b], [-a, b]];
	const head = [[-c, -d], [c, -d], [c, d], [-c, d]];
	const points: number[] = [];
	for (let i = 0; i < 4; i++) {
		const j = (i + 1) % 4;
		const [p, q, r, s] = [[foot[i][0], 0, foot[i][1]], [foot[j][0], 0, foot[j][1]], [head[j][0], CAP, head[j][1]], [head[i][0], CAP, head[i][1]]];
		points.push(...p, ...r, ...q, ...p, ...s, ...r);
	}
	const sides = new THREE.BufferGeometry();
	sides.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
	sides.computeVertexNormals();
	return sides;
}

/** The keyboard, lying at the origin with its keys facing up and its space bar towards +z. All copies share their shapes. */
export function buildKeyboard(m: Materials) {
	const white = new THREE.MeshStandardMaterial({ color: "#d9d4d0", roughness: 0.55 });
	const tinted = new THREE.MeshStandardMaterial({ color: "#587a91", roughness: 0.55 });
	const [left, back] = [(-WIDE / 2) * U, (-DEEP / 2) * U];
	const kit = new Kit();
	kit.put(m.paper, new RoundedBoxGeometry((WIDE + RIM * 2) * U, CASE, (DEEP + RIM * 2) * U, 3, 0.01), [0, CASE / 2, 0]);
	for (const [x, y, w, h] of [[0, 0, 1, 1], [2, 0, 4, 1], [6.5, 0, 4, 1], [11, 0, 4, 1], [15.25, 0, 1, 1], [0, 1.3, 15, 3], [0, 4.3, 14, 1], [0, 5.3, 13, 1], [15.25, 1.3, 1, 4], [14.25, 4.55, 1, 1], [13.25, 5.55, 3, 1]])
		kit.box(m.coal, [(w + 0.06) * U, 0.004, (h + 0.06) * U], [left + (x + w / 2) * U, CASE, back + (y + h / 2) * U]);
	const tops: THREE.BufferGeometry[] = [];
	for (const key of KEYS) {
		const [x, z] = [left + (key.x + key.w / 2) * U, back + (key.y + 0.5) * U];
		kit.put(key.tinted ? tinted : white, capSides(key.w), [x, CASE + 0.002, z]);
		const inset = 0.03 + SLOPE;
		const top = new THREE.PlaneGeometry((key.w - inset * 2) * U, (1 - inset * 2) * U).rotateX(-Math.PI / 2);
		const { position, uv } = top.attributes;
		for (let i = 0; i < uv.count; i++) uv.setXY(i, (key.x + key.w / 2 + position.getX(i) / U) / WIDE, 1 - (key.y + 0.5 + position.getZ(i) / U) / DEEP);
		tops.push(top.translate(x, CASE + 0.002 + CAP, z));
	}
	for (const y of [1.55, 1.95, 2.35]) kit.box(m.signalGreen, [0.09 * U, 0.003, 0.09 * U], [left + 15.12 * U, CASE + 0.002, back + y * U]);

	const board = kit.build();
	const lettering = new THREE.Mesh(mergeGeometries(tops), new THREE.MeshStandardMaterial({ map: paintTops(), roughness: 0.5 }));
	lettering.receiveShadow = true;
	board.add(lettering);
	// It stands on its feet at the back, which tilts it towards whoever types.
	board.rotation.x = 0.08;
	board.position.y = 0.012;

	const rear = back - RIM * U;
	const plug = left + 2.6 * U;
	const group = new Kit()
		.box(m.coal, [0.05, 0.026, 0.02], [left + 0.05, 0.013, rear + 0.03])
		.box(m.coal, [0.05, 0.026, 0.02], [-left - 0.05, 0.013, rear + 0.03])
		.box(m.paper, [0.03, 0.014, 0.04], [plug, 0.04, rear - 0.015])
		.pipe(m.paper, [[plug, 0.04, rear - 0.03], [plug + 0.01, 0.02, rear - 0.1], [plug - 0.07, 0.008, rear - 0.2], [plug - 0.04, 0.008, rear - 0.33], [plug - 0.04, -0.03, rear - 0.4], [plug - 0.04, -0.4, rear - 0.39]], 0.006, 24, 8)
		.build();
	group.add(board);
	return group;
}

/** A mouse at the origin, its buttons towards -z. */
export function buildMouse(m: Materials, shell: THREE.Material) {
	const [w, h, l] = [0.058, 0.056, 0.098];
	const over = (angle: number): [number, number, number] => [0, Math.sin(angle) * h, -Math.cos(angle) * l];
	return new Kit()
		.put(shell, new THREE.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(w, h, l))
		.pipe(m.steelDark, [0.15, 0.5, 0.85, 1.2, 1.5].map(over), 0.0022, 12, 6)
		.cyl(m.concrete, 0.013, 0.013, 0.012, [0, Math.sin(0.85) * h, -Math.cos(0.85) * l], 16, [0, 0, Math.PI / 2])
		.build();
}
