import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { Kit, type Materials } from "./kit";
import { LEVELS } from "./models";

/** Things on the platforms that a visitor walks around, for each floor from the top: x from and to, z from and to. */
export const FURNITURE: Record<number, [number, number, number, number][]> = {
	0: [[-3.95, -3.2, 5, 5.7], [2.65, 3.4, 4.95, 5.7]],
	1: [[-3.15, -1.35, 2.4, 3.3], [-3.95, -3.35, 5.05, 5.7], [3.2, 3.95, 5.05, 5.7]],
	2: [[-3.95, -1.7, 4.75, 5.75], [1.75, 2.35, 5.05, 5.7]],
	3: [[-3.85, -2.95, 4.95, 5.7]],
};

const SLIDES = 5;
const [LONG, SHORT] = [512, 288];

/** One row of slides for all displays of one format, so they change together like the real ones. */
function paintSlides(width: number, height: number) {
	const canvas = document.createElement("canvas");
	canvas.width = width * SLIDES;
	canvas.height = height;
	const pen = canvas.getContext("2d")!;
	const draw = () => {
		const text = (words: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = "left") => {
			pen.font = `800 ${size}px Archivo, "Segoe UI", Arial, sans-serif`;
			pen.fillStyle = color;
			pen.textAlign = align;
			pen.fillText(words, x, y);
		};
		const slide = (index: number, from: string, to: string) => {
			pen.setTransform(1, 0, 0, 1, index * width, 0);
			const shade = pen.createLinearGradient(0, 0, width, height);
			shade.addColorStop(0, from);
			shade.addColorStop(1, to);
			pen.fillStyle = shade;
			pen.fillRect(0, 0, width, height);
		};
		pen.textBaseline = "middle";
		const [middle, tall] = [width / 2, height > width];

		slide(0, "#0c2f3a", "#17606c");
		text("SCREENTIX", middle, height * 0.4, 42, "#ffffff", "center");
		pen.fillStyle = "#f0e500";
		pen.fillRect(middle - 62, height * 0.4 + 34, 124, 8);
		text("● LIVE", middle, height * 0.4 + 78, 28, "#4fe3a1", "center");

		slide(1, "#fff6df", "#f6dfab");
		text("MENU", 26, 48, 50, "#7a2c1a");
		[["Espresso", "55"], ["Latte", "79"], ["Svíčková", "199"], ["Kofola", "45"]].forEach(([name, price], i) => {
			const y = 112 + i * (tall ? 72 : 44);
			text(name, 26, y, 30, "#2b2320");
			text(price, width - 26, y, 30, "#c2412a", "right");
		});

		slide(2, "#e5007e", "#ff8a3c");
		text("−30 %", middle, height * 0.43, tall ? 88 : 116, "#ffffff", "center");
		text("NEW 2026", middle, height * 0.43 + 82, 34, "#ffffff", "center");

		slide(3, "#101a4a", "#2b3fae");
		text("HALL A", 26, 46, 44, "#f0e500");
		[["17:00", "Keynote"], ["18:30", "Real-time UI"], ["20:00", "Cloud"], ["21:00", "Party"]].forEach(([time, name], i) => {
			const y = 110 + i * (tall ? 78 : 46);
			text(time, 26, y, 26, "#9db2ff");
			text(name, 108, y, 26, "#ffffff");
		});

		slide(4, "#f0e500", "#ffd000");
		text("AHOJ!", middle, height * 0.4, tall ? 82 : 100, "#0c2f3a", "center");
		text("WELCOME", middle, height * 0.4 + 76, 36, "#0c2f3a", "center");
		pen.setTransform(1, 0, 0, 1, 0, 0);
	};
	return painted(canvas, draw, "Š");
}

/** Chalk on a blackboard: how a website comes to be. */
function paintChalk() {
	const canvas = document.createElement("canvas");
	canvas.width = 1024;
	canvas.height = 600;
	const pen = canvas.getContext("2d")!;
	const draw = () => {
		pen.fillStyle = "#1d3a34";
		pen.fillRect(0, 0, 1024, 600);
		pen.lineCap = pen.lineJoin = "round";
		const text = (words: string, x: number, y: number, size: number, color = "#f2efe2") => {
			pen.font = `700 ${size}px "Segoe Print", "Bradley Hand", "Comic Sans MS", cursive`;
			pen.fillStyle = color;
			pen.fillText(words, x, y);
		};
		const line = (color: string, ...points: [number, number][]) => {
			pen.strokeStyle = color;
			pen.lineWidth = 6;
			pen.beginPath();
			points.forEach(([x, y], i) => (i ? pen.lineTo(x, y) : pen.moveTo(x, y)));
			pen.stroke();
		};
		const frame = (color: string, x: number, y: number, w: number, h: number) => line(color, [x, y], [x + w, y + 3], [x + w - 2, y + h], [x + 2, y + h - 2], [x, y]);
		const [white, blue, yellow, pink] = ["#f2efe2", "#7fc4ff", "#ffe07a", "#ff9fb4"];
		// A page: header, picture and three boxes.
		frame(white, 50, 50, 400, 480);
		line(white, [50, 120], [450, 122]);
		text("logo", 72, 100, 34, yellow);
		for (const y of [78, 90, 102]) line(white, [395, y], [428, y]);
		frame(blue, 80, 150, 340, 170);
		line(blue, [80, 320], [190, 215], [260, 285], [320, 240], [420, 318]);
		for (const x of [80, 200, 320]) frame(pink, x, 355, 100, 90);
		for (const y of [475, 500]) line(white, [80, y], [y === 475 ? 400 : 310, y]);
		// What it is made of, and the way it goes.
		text("<template>", 520, 105, 46, blue);
		text('v-for="web"', 560, 170, 40, yellow);
		text("</template>", 520, 232, 46, blue);
		["design", "code", "deploy"].forEach((step, i) => {
			const y = 330 + i * 86;
			frame(white, 530, y - 42, 200, 60);
			text(step, 556, y, 36, i === 2 ? pink : white);
			if (i < 2) line(yellow, [630, y + 22], [630, y + 40], [618, y + 30], [630, y + 40], [642, y + 30]);
		});
		// The cat gets everywhere.
		line(white, [820, 520], [815, 430], [838, 395], [856, 425], [890, 425], [908, 395], [930, 430], [925, 520], [820, 520]);
		for (const x of [852, 892]) line(white, [x, 458], [x, 464]);
		line(white, [925, 510], [975, 490], [965, 440]);
	};
	return painted(canvas, draw);
}

/** Lettering in the site's own typeface, which may still be on its way when it is first drawn. */
function painted(canvas: HTMLCanvasElement, draw: () => void, sample?: string) {
	draw();
	const texture = new THREE.CanvasTexture(canvas);
	texture.colorSpace = THREE.SRGBColorSpace;
	texture.anisotropy = 8;
	texture.wrapS = THREE.RepeatWrapping;
	if (sample)
		document.fonts?.load("800 40px Archivo", sample).then(() => {
			draw();
			texture.needsUpdate = true;
		}).catch(() => undefined);
	return texture;
}

/** An office chair for someone facing +z, with the backpack of whoever sits on it. */
export function buildChair(m: Materials) {
	const group = new Kit()
		.cyl(m.steelDark, 0.04, 0.05, 0.3, [0, 0.27, 0], 12)
		.box(m.coal, [0.54, 0.1, 0.52], [0, 0.45, 0.04])
		.box(m.coal, [0.5, 0.56, 0.09], [0, 0.88, -0.29], [-0.08, 0, 0])
		.beam(m.steelDark, [0, 0.42, -0.2], [0, 0.72, -0.31], 0.07)
		.build();
	const foot = new Kit();
	for (let i = 0; i < 5; i++) {
		const [x, z] = [Math.sin(i * 1.2566) * 0.32, Math.cos(i * 1.2566) * 0.32];
		foot.beam(m.steelDark, [0, 0.13, 0], [x, 0.09, z], 0.06).put(m.coal, new THREE.SphereGeometry(0.05, 10, 8), [x, 0.05, z]);
	}
	group.add(foot.build());
	const pack = new Kit().box(m.rust, [0.4, 0.5, 0.2], [0, 0.84, -0.47]).box(m.yellow, [0.25, 0.17, 0.06], [0, 0.76, -0.59]).build();
	group.add(pack);
	return { group, pack };
}

/** What makes each platform its own place. */
export function buildDecor(m: Materials) {
	const group = new THREE.Group();
	const kit = new Kit();
	const on = (level: number, x: number, z: number, turn = 0) => {
		const y = LEVELS[level] + 0.13;
		kit.place(x, y, z, turn);
		return new THREE.Matrix4().makeRotationY(turn).setPosition(x, y, z);
	};

	// ITIXO: Screentix on all kinds of displays, which all switch at the same moment.
	const tall = { map: paintSlides(SHORT, LONG), faces: [] as THREE.BufferGeometry[] };
	const wide = { map: paintSlides(LONG, SHORT), faces: [] as THREE.BufferGeometry[] };
	const show = (format: typeof tall, frame: THREE.Matrix4, w: number, h: number, at: [number, number, number], tilt = 0, turn = 0, slide = 0) => {
		const face = new THREE.PlaneGeometry(w, h);
		const uv = face.attributes.uv;
		for (let i = 0; i < uv.count; i++) uv.setX(i, (uv.getX(i) * 0.998 + 0.001 + slide) / SLIDES);
		const pose = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(tilt, turn, 0, "YXZ")).setPosition(...at);
		format.faces.push(face.applyMatrix4(frame.clone().multiply(pose)));
	};
	const totem = (x: number, z: number, turn: number, slide: number) => {
		const frame = on(0, x, z, turn);
		kit.box(m.steelDark, [0.82, 0.07, 0.5], [0, 0.035, 0]);
		kit.box(m.coal, [0.74, 1.95, 0.14], [0, 1.04, 0]);
		for (const side of [1, -1]) {
			kit.box(m.pink, [0.62, 0.06, 0.02], [0, 0.5, side * 0.071]);
			show(tall, frame, 0.63, 1.12, [0, 1.3, side * 0.074], 0, side > 0 ? 0 : Math.PI, slide);
		}
	};
	totem(-3.58, 5.35, 0.45, 0);
	totem(-2.3, 2.3, 0.12, 2);
	// A wall of LED panels.
	let frame = on(0, 1.95, 2.25, -0.08);
	kit.box(m.coal, [2.02, 1.18, 0.12], [0, 1.78, 0]);
	for (const x of [-0.75, 0.75]) {
		kit.beam(m.steelDark, [x, 0, -0.02], [x, 1.3, -0.02], 0.09);
		kit.box(m.steelDark, [0.12, 0.06, 0.7], [x, 0.03, 0]);
	}
	show(wide, frame, 1.92, 1.08, [0, 1.78, 0.066], 0, 0, 3);
	// A board to put on the pavement, with a display on either side.
	frame = on(0, 3.02, 5.32, -0.4);
	for (const side of [1, -1]) {
		const lean = -0.17 * side;
		kit.box(m.paper, [0.68, 1.24, 0.06], [0, 0.64, side * 0.14], [lean, 0, 0]);
		show(tall, frame, 0.56, 0.995, [0, 0.67, side * 0.172], -0.17, side > 0 ? 0 : Math.PI, 4);
	}
	// One more on a pole, over the way to the trolley.
	frame = on(0, -3.45, -1.3, 0.25);
	kit.cyl(m.steelDark, 0.05, 0.05, 2.1, [0, 1.05, -0.06], 12);
	kit.cyl(m.steelDark, 0.3, 0.34, 0.07, [0, 0.035, -0.06], 20);
	kit.box(m.coal, [1.26, 0.74, 0.08], [0, 2.2, 0]);
	show(wide, frame, 1.18, 0.664, [0, 2.2, 0.046], 0, 0, 1);

	// Self-employed: at home, with more plants than furniture.
	const leaf = (length: number, width: number, azimuth: number, lean: number, y: number, mat: THREE.Material, x = 0, z = 0) => {
		const blade = new THREE.SphereGeometry(0.5, 10, 8).scale(width, length, 0.03).translate(0, length / 2, 0);
		const turn = new THREE.Matrix4().makeRotationY(azimuth).multiply(new THREE.Matrix4().makeRotationX(lean)).setPosition(x, y, z);
		kit.add(mat, blade, turn);
	};
	const pot = (radius: number, height: number, mat: THREE.Material) => {
		kit.cyl(mat, radius, radius * 0.72, height, [0, height / 2, 0], 20);
		kit.cyl(m.coal, radius * 0.88, radius * 0.88, 0.02, [0, height, 0], 20);
	};
	const fern = (x: number, z: number, size: number, mat: THREE.Material) => {
		on(1, x, z, x * 3);
		pot(0.24 * size, 0.38 * size, mat);
		for (let i = 0; i < 14; i++) leaf((0.75 + (i % 4) * 0.13) * size, 0.17 * size, i * 2.4, 0.18 + (i / 14) * 0.85, 0.36 * size, i % 3 ? m.leaf : m.leafDark);
	};
	const fig = (x: number, z: number, height: number, mat: THREE.Material) => {
		on(1, x, z, z);
		pot(0.27, 0.42, mat);
		kit.beam(m.wood, [0, 0.4, 0], [0.05, height, 0.02], 0.055);
		for (let i = 0; i < 16; i++) leaf(0.42, 0.27, i * 2.4, 0.55 + (i % 3) * 0.32, 0.75 + (i / 16) * (height - 0.7), i % 4 ? m.leafDark : m.leaf, 0.04, 0.01);
	};
	fig(-3.62, 5.38, 2.05, m.paper);
	fern(3.58, 5.38, 1.05, m.teal);
	fig(2.95, 2.25, 1.75, m.brick);
	fern(-1.05, 2.45, 0.8, m.paper);
	fern(-3.55, 1.8, 1.15, m.brick);
	// A rug, a sofa and a lamp to read by.
	on(1, 0.45, 4.05);
	kit.cyl(m.rust, 1.45, 1.45, 0.02, [0, 0.01, 0], 40);
	kit.cyl(m.cream, 1.25, 1.25, 0.024, [0, 0.014, 0], 40);
	kit.cyl(m.teal, 0.85, 0.85, 0.028, [0, 0.018, 0], 40);
	on(1, -2.25, 2.8, 0.06);
	kit.box(m.teal, [1.75, 0.3, 0.8], [0, 0.3, 0]);
	kit.box(m.teal, [1.75, 0.62, 0.22], [0, 0.62, -0.33], [-0.12, 0, 0]);
	for (const x of [-0.8, 0.8]) kit.box(m.teal, [0.2, 0.36, 0.8], [x, 0.52, 0]);
	for (const x of [-0.34, 0.34]) kit.box(m.cream, [0.64, 0.12, 0.6], [x, 0.5, 0.07]);
	kit.box(m.yellow, [0.38, 0.38, 0.13], [-0.48, 0.74, -0.08], [-0.25, 0.2, 0.15]);
	kit.box(m.rust, [0.36, 0.36, 0.13], [0.5, 0.73, -0.08], [-0.25, -0.2, -0.1]);
	on(1, -3.42, 2.75);
	kit.cyl(m.steelDark, 0.2, 0.22, 0.05, [0, 0.025, 0], 20);
	kit.cyl(m.steelDark, 0.025, 0.025, 1.6, [0, 0.82, 0], 8);
	kit.cyl(m.lamp, 0.17, 0.29, 0.34, [0, 1.72, 0], 24);
	// Books, with a plant on every shelf that has room.
	on(1, 1.75, 2.3, -0.05);
	for (const x of [-0.72, 0.72]) kit.box(m.wood, [0.06, 1.9, 0.34], [x, 0.95, 0]);
	[0.1, 0.68, 1.26, 1.87].forEach((y, shelf) => {
		kit.box(m.wood, [1.5, 0.05, 0.34], [0, y, 0]);
		if (shelf === 3) return;
		for (let i = 0; i < 11 - shelf * 2; i++) {
			const height = 0.28 + ((i * 7 + shelf * 5) % 5) * 0.035;
			kit.box([m.rust, m.jacket, m.cream, m.teal, m.yellow, m.brick][(i * 5 + shelf) % 6], [0.075, height, 0.24], [-0.62 + i * 0.086, y + 0.03 + height / 2, 0]);
		}
	});
	for (const [x, y, size] of [[0.48, 0.71, 0.5], [0.36, 1.29, 0.55], [-0.35, 1.9, 0.75], [0.4, 1.9, 0.55]]) {
		kit.cyl(m.paper, 0.13 * size, 0.1 * size, 0.2 * size, [x, y + 0.1 * size, 0], 14);
		for (let i = 0; i < 9; i++) leaf(0.42 * size, 0.13 * size, i * 2.4, 0.3 + (i / 9) * 1.1, y + 0.18 * size, i % 2 ? m.leaf : m.leafDark, x, 0);
	}
	// Flower boxes along the railing.
	for (const x of [-2.4, -0.4, 1.6]) {
		on(1, x, 6.03);
		kit.box(m.wood, [1.25, 0.24, 0.26], [0, 0.72, 0]);
		for (let i = 0; i < 9; i++) {
			const at = -0.52 + i * 0.13;
			leaf(0.34, 0.11, i * 1.9, 0.35, 0.8, i % 2 ? m.leaf : m.leafDark, at, 0);
			kit.put([m.blossom, m.signalRed, m.yellow][(i + Math.round(x)) % 3 < 0 ? 0 : (i + Math.round(x + 3)) % 3], new THREE.SphereGeometry(0.065, 10, 8), [at + 0.03, 1.06 + (i % 3) * 0.05, 0.03 * ((i % 3) - 1)]);
		}
	}

	// First Information Systems: a building site that fits between the desks.
	on(2, -2.82, 5.25);
	kit.box(m.gravel, [2.2, 0.06, 0.95], [0, 0.03, 0]);
	kit.put(m.gravel, new THREE.ConeGeometry(0.36, 0.34, 18), [0.78, 0.2, 0.05]);
	kit.put(m.gravel, new THREE.ConeGeometry(0.24, 0.22, 18), [0.92, 0.15, -0.22]);
	for (const y of [0.08, 0.46, 0.84]) kit.box(m.concrete, [0.62, 0.05, 0.56], [-0.75, y, -0.05]);
	for (const x of [-1.02, -0.48]) for (const z of [-0.29, 0.19]) kit.box(m.concrete, [0.06, y2(x, z), 0.06], [x, y2(x, z) / 2 + 0.08, z]);
	kit.box(m.brick, [0.5, 0.33, 0.05], [-0.75, 0.27, -0.29]);
	kit.box(m.brick, [0.05, 0.33, 0.42], [-1.02, 0.27, -0.05]);
	kit.box(m.brick, [0.3, 0.2, 0.05], [-0.86, 0.58, -0.29]);
	const cone = (x: number, z: number) => {
		kit.box(m.hivis, [0.14, 0.02, 0.14], [x, 0.07, z]);
		kit.put(m.hivis, new THREE.ConeGeometry(0.05, 0.17, 14), [x, 0.16, z]);
		kit.cyl(m.paper, 0.026, 0.034, 0.035, [x, 0.16, z], 14);
	};
	for (const [x, z] of [[-0.35, 0.36], [0.1, 0.38], [0.55, 0.36]]) cone(x, z);

	const tracks = (made: Kit) => {
		for (const z of [-0.14, 0.14]) {
			made.box(m.coal, [0.46, 0.13, 0.09], [0, 0.07, z]);
			for (const x of [-0.23, 0.23]) made.cyl(m.coal, 0.065, 0.065, 0.09, [x, 0.07, z], 14, [Math.PI / 2, 0, 0]);
		}
	};
	const dozer = new Kit().box(m.yellow, [0.42, 0.15, 0.2], [0.03, 0.2, 0]).box(m.yellow, [0.18, 0.18, 0.2], [-0.12, 0.34, 0]).box(m.screen, [0.13, 0.11, 0.21], [-0.11, 0.36, 0]).cyl(m.steelDark, 0.014, 0.014, 0.13, [0.14, 0.33, 0.05], 8).box(m.steelDark, [0.05, 0.2, 0.42], [0.36, 0.13, 0], [0, 0, 0.15]);
	for (const z of [-0.17, 0.17]) dozer.beam(m.steelDark, [0, 0.12, z], [0.34, 0.1, z], 0.03);
	tracks(dozer);
	const bulldozer = dozer.build();
	group.add(bulldozer);

	const digger = (x: number, z: number, turn: number, size: number) => {
		const base = new Kit();
		tracks(base);
		const whole = base.build();
		const top = new Kit().box(m.yellow, [0.36, 0.15, 0.28], [-0.06, 0.24, 0]).box(m.yellow, [0.16, 0.2, 0.13], [0.06, 0.38, 0.07]).box(m.screen, [0.12, 0.13, 0.135], [0.085, 0.4, 0.07])
			.beam(m.yellow, [0.08, 0.27, -0.06], [0.42, 0.62, -0.06], 0.06).beam(m.yellow, [0.42, 0.62, -0.06], [0.62, 0.3, -0.06], 0.05).beam(m.steelDark, [0.2, 0.27, -0.06], [0.33, 0.5, -0.06], 0.03)
			.box(m.steelDark, [0.13, 0.13, 0.16], [0.59, 0.24, -0.06], [0, 0, 0.5]).build();
		whole.add(top);
		whole.position.set(x, LEVELS[2] + 0.13, z);
		whole.rotation.y = turn;
		whole.scale.setScalar(size);
		group.add(whole);
		return top;
	};
	const diggers = [digger(2.05, 5.38, 2.5, 1.1), digger(-1.35, 2.75, -0.6, 1)];

	/** A tower crane; its arm turns. */
	const crane = (x: number, z: number, height: number, reach: number) => {
		on(2, x, z);
		kit.box(m.concrete, [0.55, 0.12, 0.55], [0, 0.06, 0]);
		const s = 0.09;
		for (const [a, b] of [[-s, -s], [s, -s], [s, s], [-s, s]]) kit.beam(m.yellow, [a, 0.1, b], [a, height, b], 0.03);
		const bays = Math.round(height / 0.26);
		for (let i = 0; i < bays; i++) {
			const [low, high] = [0.12 + (i / bays) * (height - 0.12), 0.12 + ((i + 1) / bays) * (height - 0.12)];
			const flip = i % 2 ? s : -s;
			for (const side of [-s, s]) kit.beam(m.yellow, [flip, low, side], [-flip, high, side], 0.018).beam(m.yellow, [side, low, flip], [side, high, -flip], 0.018);
		}
		const arm = new Kit().box(m.steelDark, [0.24, 0.08, 0.24], [0, 0.04, 0]).box(m.paper, [0.16, 0.2, 0.16], [0.04, -0.1, 0.17]).beam(m.yellow, [0, 0.05, 0], [0, 0.45, 0], 0.05);
		for (const side of [-0.06, 0.06]) arm.beam(m.yellow, [-reach * 0.38, 0.09, side], [reach, 0.09, side], 0.025);
		arm.beam(m.yellow, [-0.05, 0.2, 0], [reach, 0.2, 0], 0.025);
		for (let i = 0; i < 12; i++) arm.beam(m.yellow, [(i / 12) * reach, i % 2 ? 0.2 : 0.09, 0], [((i + 1) / 12) * reach, i % 2 ? 0.09 : 0.2, 0], 0.016);
		arm.beam(m.steelDark, [0, 0.45, 0], [reach * 0.75, 0.2, 0], 0.012).beam(m.steelDark, [0, 0.45, 0], [-reach * 0.36, 0.1, 0], 0.012);
		arm.box(m.concrete, [0.2, 0.26, 0.18], [-reach * 0.34, -0.03, 0]);
		arm.beam(m.steelDark, [reach * 0.72, 0.08, 0], [reach * 0.72, -0.62, 0], 0.014).box(m.brick, [0.24, 0.13, 0.16], [reach * 0.72, -0.68, 0]);
		const made = arm.build();
		made.position.set(x, LEVELS[2] + 0.13 + height, z);
		group.add(made);
		return made;
	};
	const cranes = [crane(2.35, 2.35, 2.35, 1.25), crane(-3.72, 5.5, 1.75, 0.95)];

	// Webdevel: blackboards.
	const chalk: THREE.BufferGeometry[] = [];
	const blackboard = (x: number, z: number, turn: number, w: number, y: number, legs: boolean) => {
		const h = w * 0.586;
		const spot = on(3, x, z, turn);
		kit.box(m.wood, [w + 0.12, h + 0.12, 0.06], [0, y, 0]);
		kit.box(m.wood, [w * 0.8, 0.04, 0.12], [0, y - h / 2 - 0.05, 0.07]);
		for (const [i, piece] of [m.paper, m.codeA, m.yellow, m.blossom].entries()) kit.box(piece, [0.09, 0.025, 0.025], [-w * 0.25 + i * 0.14, y - h / 2 - 0.02, 0.09]);
		if (legs) for (const side of [-1, 1]) {
			kit.beam(m.wood, [side * (w / 2 + 0.08), 0.08, 0], [side * (w / 2 + 0.08), y + h / 2 + 0.05, 0], 0.07);
			kit.box(m.wood, [0.08, 0.06, 0.62], [side * (w / 2 + 0.08), 0.09, 0]);
			for (const end of [-0.26, 0.26]) kit.put(m.coal, new THREE.SphereGeometry(0.045, 10, 8), [side * (w / 2 + 0.08), 0.045, end]);
		}
		chalk.push(new THREE.PlaneGeometry(w, h).applyMatrix4(spot.multiply(new THREE.Matrix4().makeTranslation(0, y, 0.034))));
	};
	blackboard(-2.35, 2.62, 0.16, 1.85, 1.5, true);
	blackboard(2.2, 2.45, -0.12, 1.3, 1.45, true);
	// One for the pavement, seen from both sides.
	for (const side of [0, Math.PI]) blackboard(-3.4 + Math.sin(0.5 + side) * 0.05, 5.32 + Math.cos(0.5 + side) * 0.05, 0.5 + side, 0.82, 0.86, false);
	on(3, -3.4, 5.32, 0.5);
	for (const x of [-0.36, 0.36]) for (const z of [-0.2, 0.2]) kit.beam(m.wood, [x, 0, z], [x, 0.65, 0], 0.05);

	group.add(kit.build());

	const lit: THREE.MeshBasicMaterial[] = [];
	const paint = (faces: THREE.BufferGeometry[], map: THREE.Texture) => {
		const material = new THREE.MeshBasicMaterial({ map });
		lit.push(material);
		group.add(new THREE.Mesh(mergeGeometries(faces), material));
		faces.forEach((face) => face.dispose());
		return material;
	};
	paint(tall.faces, tall.map);
	paint(wide.faces, wide.map);
	const board = paint(chalk, paintChalk());

	return {
		group,
		update(elapsed: number, night: number) {
			// Somebody publishes a new slide every few seconds, and it is on every display at once.
			const [count, phase] = [Math.floor(elapsed / 4), (elapsed / 4) % 1];
			const step = Math.min(1, phase / 0.13);
			const slide = (count + step * step * (3 - 2 * step)) % SLIDES;
			tall.map.offset.x = wide.map.offset.x = slide / SLIDES;
			for (const material of lit) material.color.setScalar(0.94);
			board.color.setScalar(0.86 - night * 0.42);

			// To the heap and back.
			const drive = Math.sin(elapsed * 0.55);
			bulldozer.position.set(-2.75 + drive * 0.28, LEVELS[2] + 0.19, 5.27 + Math.sin(elapsed * 9) * 0.002);
			diggers.forEach((top, i) => (top.rotation.y = Math.sin(elapsed * 0.4 + i * 2) * 0.8));
			cranes.forEach((arm, i) => (arm.rotation.y = i ? -0.3 + Math.sin(elapsed * 0.23) * 0.55 : 3.6 + Math.sin(elapsed * 0.19 + 1) * 0.6));
		},
	};
}

/** The front columns of the unfinished house reach the roof, one at the back is still short. */
const y2 = (x: number, z: number) => (x > -0.6 && z < 0 ? 0.95 : 0.76);
