import * as THREE from "three";
import { Kit, type Materials } from "./kit";
import type { SignLanguage } from "./signposts";

/** Names of the floors from the top down. The last one is the ground, number 0. */
export type FloorNames = Record<SignLanguage, string[]>;

const [WIDTH, HEIGHT, GAP] = [0.52, 0.107, 0.012];
const [COLUMN, ROW] = [768, 158];
/** Middle of the panel above the cabin floor, and how far its face stands from the middle of the cabin. */
export const PANEL = { height: 1.84, depth: 0.45 };

/** Every button in both languages on one picture: a row per floor, a column per language. */
function paintButtons(names: FloorNames) {
	const canvas = document.createElement("canvas");
	canvas.width = COLUMN * 2;
	canvas.height = ROW * names.en.length;
	const pen = canvas.getContext("2d")!;
	const draw = () => {
		pen.fillStyle = "#fffaf0";
		pen.fillRect(0, 0, canvas.width, canvas.height);
		pen.textBaseline = "middle";
		(["en", "cs"] as const).forEach((language, column) =>
			names[language].forEach((name, row) => {
				const [x, y] = [column * COLUMN, row * ROW];
				pen.fillStyle = "#10222b";
				pen.fillRect(x + 18, y + 18, ROW - 36, ROW - 36);
				pen.font = '800 78px Archivo, "Segoe UI", Arial, sans-serif';
				pen.textAlign = "left";
				pen.fillText(name, x + ROW + 14, y + ROW * 0.53, COLUMN - ROW - 40);
				pen.fillStyle = "#fffaf0";
				pen.textAlign = "center";
				pen.fillText(String(names.en.length - 1 - row), x + ROW / 2, y + ROW * 0.53);
			}),
		);
	};
	draw();
	const texture = new THREE.CanvasTexture(canvas);
	texture.colorSpace = THREE.SRGBColorSpace;
	texture.anisotropy = 8;
	// The site's own typeface may still be on its way.
	document.fonts?.load('800 78px Archivo', "Žk").then(() => {
		draw();
		texture.needsUpdate = true;
	}).catch(() => undefined);
	return texture;
}

/** The buttons on the back wall of the lift. Look at one to light it up. */
export function createFloorPanel(m: Materials, names: FloorNames) {
	const count = names.en.length;
	const texture = paintButtons(names);
	const total = count * HEIGHT + (count - 1) * GAP;
	const group = new Kit()
		.box(m.yellow, [WIDTH + 0.08, total + 0.08, 0.05], [0, 0, -0.055])
		.box(m.steelDark, [WIDTH + 0.04, total + 0.04, 0.05], [0, 0, -0.045])
		.build(false);
	group.position.set(0, PANEL.height, -PANEL.depth);

	const buttons = Array.from({ length: count }, (_, floor) => {
		const face = new THREE.PlaneGeometry(WIDTH, HEIGHT);
		const uv = face.attributes.uv;
		for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 2, 1 - (floor + 1 - uv.getY(i)) / count);
		const button = new THREE.Mesh(face, new THREE.MeshBasicMaterial({ map: texture }));
		button.position.y = total / 2 - HEIGHT / 2 - floor * (HEIGHT + GAP);
		button.userData.floor = floor;
		// The layer of everything that can be clicked.
		button.layers.enable(1);
		group.add(button);
		return button;
	});
	const [plain, lit, here] = [new THREE.Color("#ddd3bb"), new THREE.Color("#ffc21f"), new THREE.Color("#85827a")];
	const pushed = buttons.map(() => 0);

	return {
		group,
		/** The floor of the button a ray hits. */
		find(ray: THREE.Raycaster): number | null {
			return (ray.intersectObjects(buttons, false)[0]?.object.userData.floor as number | undefined) ?? null;
		},
		/** Where the finger goes, off the writing. */
		spot(floor: number) {
			return buttons[floor].localToWorld(new THREE.Vector3(WIDTH * 0.36, 0, pushed[floor] > 0 ? 0 : 0.004));
		},
		press(floor: number) {
			pushed[floor] = 0.3;
		},
		/** The floor being looked at or travelled to is lit. The one the lift stands at is dimmed. */
		update(dt: number, glowing: number | null, standing: number | null, night: number) {
			buttons.forEach((button, floor) => {
				pushed[floor] = Math.max(0, pushed[floor] - dt);
				button.position.z = pushed[floor] > 0 ? -0.014 : 0;
				button.material.color.copy(floor === glowing ? lit : floor === standing ? here : plain).multiplyScalar(1 - night * 0.18);
			});
		},
		setLanguage(language: SignLanguage) {
			texture.offset.x = language === "cs" ? 0.5 : 0;
		},
	};
}
