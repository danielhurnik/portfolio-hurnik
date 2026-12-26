import * as THREE from "three";
import { Kit, type Materials } from "./kit";

const [WIDTH, HEIGHT] = [1200, 460];
const INK = "#1c2742";
const FOAM = "#eee6d2";

type Dot = [x: number, y: number, radius: number];

/** The desk mat at Daniel's home: a drawing after Hokusai's Great Wave, with a peach sky. */
function paintWave() {
	const canvas = document.createElement("canvas");
	canvas.width = WIDTH;
	canvas.height = HEIGHT;
	const pen = canvas.getContext("2d")!;
	pen.lineCap = pen.lineJoin = "round";

	/** A soft line through all points. */
	const trace = (points: [number, number][]) => {
		pen.beginPath();
		pen.moveTo(...points[0]);
		for (let i = 1; i < points.length - 1; i++) {
			const [[x, y], [nx, ny]] = [points[i], points[i + 1]];
			pen.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2);
		}
		pen.lineTo(...points[points.length - 1]);
	};
	const shape = (fill: string, ...points: [number, number][]) => {
		trace(points);
		pen.closePath();
		pen.fillStyle = fill;
		pen.fill();
		pen.strokeStyle = INK;
		pen.lineWidth = 4;
		pen.stroke();
	};
	const stripe = (color: string, width: number, ...points: [number, number][]) => {
		trace(points);
		pen.strokeStyle = color;
		pen.lineWidth = width;
		pen.stroke();
	};
	/** Dots drawn together, so that only the outline around all of them remains. */
	const blob = (dots: Dot[], fill: string) => {
		for (const [grow, color] of [[4, INK], [0, fill]] as const) {
			pen.fillStyle = color;
			for (const [x, y, radius] of dots) {
				pen.beginPath();
				pen.arc(x, y, radius + grow, 0, Math.PI * 2);
				pen.fill();
			}
		}
	};
	/** Foam along a crest, with the claws it is famous for reaching out on one side. */
	const foam = (crest: [number, number][], size: number, reach: number) => {
		const line = new THREE.CatmullRomCurve3(crest.map(([x, y]) => new THREE.Vector3(x, y, 0)));
		const steps = Math.round(line.getLength() / (size * 0.8));
		const dots: Dot[] = [];
		const shades: Dot[] = [];
		for (let i = 0; i <= steps; i++) {
			const [at, along] = [line.getPointAt(i / steps), line.getTangentAt(i / steps)];
			const radius = size * (0.75 + ((i * 7) % 5) * 0.1);
			dots.push([at.x, at.y, radius]);
			shades.push([at.x - along.y * -size * 0.5, at.y + along.x * size * 0.5, radius * 0.42]);
			// A claw: ever smaller dots on a line that curls in.
			let angle = Math.atan2(along.y, along.x) - 1.35 + ((i * 3) % 4) * 0.2;
			let [x, y] = [at.x, at.y];
			const length = reach * (0.75 + ((i * 5) % 4) * 0.17);
			for (let k = 0; k < 14; k++) {
				x += (Math.cos(angle) * length) / 14;
				y += (Math.sin(angle) * length) / 14;
				angle += 0.1;
				dots.push([x, y, size * 0.42 * (1 - k / 16)]);
			}
		}
		blob(dots, FOAM);
		pen.fillStyle = "#9cc3cb";
		for (const [x, y, radius] of shades) {
			pen.beginPath();
			pen.arc(x, y, radius, 0, Math.PI * 2);
			pen.fill();
		}
	};
	const spray = (x: number, y: number, w: number, h: number, count: number) => {
		blob(Array.from({ length: count }, (_, i): Dot => [x + ((i * 0.618) % 1) * w, y + ((i * i * 0.137 + i * 0.29) % 1) * h, 2.5 + (i % 3)]), FOAM);
	};

	const sky = pen.createLinearGradient(0, 0, 0, HEIGHT);
	sky.addColorStop(0, "#e5a98f");
	sky.addColorStop(0.45, "#ecc9ab");
	sky.addColorStop(1, "#e7dabb");
	pen.fillStyle = sky;
	pen.fillRect(0, 0, WIDTH, HEIGHT);
	pen.fillStyle = "#c9b8bf";
	pen.beginPath();
	pen.ellipse(1010, 40, 210, 46, 0, 0, Math.PI * 2);
	pen.ellipse(1130, 86, 150, 38, 0, 0, Math.PI * 2);
	pen.fill();

	// Mount Fuji, far away.
	shape("#4d7693", [560, 150], [610, 118], [660, 58], [672, 46], [690, 46], [702, 58], [754, 118], [810, 150]);
	shape(FOAM, [642, 82], [660, 58], [672, 46], [690, 46], [702, 58], [722, 82], [704, 74], [694, 90], [681, 76], [668, 92], [658, 76]);

	// The sea.
	shape("#2f5f86", [-20, 480], [-20, 330], [180, 330], [380, 230], [520, 170], [700, 210], [880, 250], [1220, 220], [1220, 480]);
	for (let i = 0; i < 4; i++) stripe(i % 2 ? "#9cc3cb" : "#1f3f66", 10, [330, 300 + i * 42], [520, 220 + i * 46], [720, 262 + i * 46], [900, 300 + i * 42]);

	// The boat behind the swell on the right.
	shape("#d9a03f", [880, 236], [960, 262], [1080, 252], [1196, 158], [1160, 262], [1080, 312], [950, 306]);
	stripe(INK, 4, [905, 250], [980, 282], [1080, 276], [1170, 200]);
	blob([[985, 252, 11], [1018, 252, 11], [1051, 248, 11]], "#e9cfae");
	shape("#234a73", [800, 480], [860, 370], [960, 300], [1050, 318], [1120, 300], [1220, 236], [1220, 480]);
	for (let i = 0; i < 3; i++) stripe(["#9cc3cb", "#3f7fa6", "#9cc3cb"][i], 13, [880 + i * 34, 470], [950 + i * 26, 366 + i * 34], [1070, 362 + i * 34], [1210, 300 + i * 46]);
	foam([[836, 420], [880, 352], [956, 300], [1040, 316], [1120, 300], [1210, 240]], 17, 62);

	// The great wave.
	shape("#234a73", [-20, 480], [-20, 130], [60, 92], [180, 76], [290, 100], [345, 170], [300, 168], [240, 186], [206, 250], [236, 350], [330, 480]);
	for (let i = 0; i < 5; i++) {
		const x = i * 40;
		stripe(i % 2 ? "#3f7fa6" : "#9cc3cb", i % 2 ? 16 : 11, [270 - x * 1.25, 480], [204 - x, 370], [168 - x * 0.9, 270], [204 - x, 190], [262 - x * 0.9, 146]);
	}
	foam([[-10, 112], [90, 82], [190, 78], [280, 102], [336, 160]], 21, 92);
	foam([[336, 160], [286, 172], [240, 200]], 14, 74);
	spray(330, 30, 180, 170, 26);
	spray(850, 180, 330, 90, 16);

	const texture = new THREE.CanvasTexture(canvas);
	texture.colorSpace = THREE.SRGBColorSpace;
	texture.anisotropy = 8;
	return texture;
}

/** How thick the mat is: whatever stands on it stands that much higher. */
export const MAT = 0.007;

/** The mat, lying at the origin with its lower edge towards +z. */
export function buildDeskMat(m: Materials) {
	const [w, d] = [1.2, 0.46];
	// The stitched edge shows as a thin border.
	const group = new Kit().box(m.blossom, [w, MAT, d], [0, MAT / 2, 0]).build();
	const picture = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.012, d - 0.012).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: paintWave(), roughness: 0.95 }));
	picture.position.y = MAT + 0.0012;
	picture.receiveShadow = true;
	group.add(picture);
	return group;
}
