import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { createMaterials, Smooth, type V3 } from "./kit";
import { createFloorPanel, type FloorNames } from "./floors";
import { createLife, type Egg } from "./life";
import grassUrl from "./scenery/grass.webp";
import dayUrl from "./scenery/panorama-day.webp";
import nightUrl from "./scenery/panorama-night.webp";
import treesUrl from "./scenery/trees.webp";
import yardUrl from "./scenery/yard.webp";
import { type Action, createPlayer, TALKERS } from "./player";
import { createSignposts, type SignLanguage, type SignNames } from "./signposts";
import {
	buildDetails,
	buildFurnace,
	buildHeadframe,
	buildStoves,
	buildSurroundings,
	buildTrain,
	HEADFRAME_X,
	LEVELS,
	STOVE_X,
	TRACK_Z,
	TRAIN_X,
	trolleyAt,
	WAGON_X,
	WALLS,
} from "./models";

export type Section = "experience" | "projects" | "skills" | "contact";
export type Stop = { section: Section; index: number } | null;

/** Pixels of the canvas covered by the interface, so subjects stay in view. */
export interface Insets {
	top: number;
	right: number;
	bottom: number;
	left: number;
}

interface WorldOptions {
	canvas: HTMLCanvasElement;
	labels: () => Partial<Record<Section, HTMLElement | null>>;
	onPick: (section: Section, index: number) => void;
	onHover: (section: Section | null) => void;
	onEgg: (egg: Egg) => void;
	/** Reports what the visitor can do where they stand. */
	onAction: (action: Action | null) => void;
	onTalk: (index: number) => void;
	/** A CV was taken from the counter, and is then held up to be read. */
	onTakeCv: () => void;
	onCv: () => void;
	/** Escape was pressed while the mouse was turning the view. */
	onEscape: () => void;
	night: boolean;
	language: SignLanguage;
	/** What the signposts say. */
	names: Record<SignLanguage, SignNames>;
	/** What the buttons in the lift say, from the top floor down. */
	floors: FloorNames;
	reducedMotion: boolean;
	/** How much of the preparation is done, from 0 to 1. */
	onProgress: (done: number) => void;
}

interface View {
	target: V3;
	azimuth: number;
	elevation: number;
	/** Width and height that must fit in the free part of the screen. */
	span: [number, number];
}

const FOV = 30;
const MIDDLE = new THREE.Vector2(0, 0);
const HOT = new THREE.Color("#ff6a00");
const COLD = new THREE.Color("#1c2a30");

const DAY = {
	zenith: "#4c9fd3", sun: "#ffe9c4", sunPower: 3.1, sky: "#cfe6f7", bounce: "#8f8a5c", ambient: 1.5,
	lamp: 0, furnace: 45, focus: 0,
};
const NIGHT = {
	zenith: "#050b1c", sun: "#9dbdf0", sunPower: 1.7, sky: "#7ea3d6", bounce: "#38424f", ambient: 1.5,
	lamp: 1.2, furnace: 150, focus: 150,
};

const LABEL_ANCHORS: Record<Section, V3> = {
	experience: [0, 34.2, 0],
	skills: [18, 15.6, 0],
	contact: [HEADFRAME_X, 18.6, 0],
	projects: [-9, 5.6, TRACK_Z],
};

function viewFor(stop: Stop): View {
	if (!stop) return { target: [0, 15.4, 0], azimuth: 0.06, elevation: 0.09, span: [66, 42] };
	const i = stop.index;
	switch (stop.section) {
		case "experience":
			return { target: [0.3, LEVELS[i] + 1.4, 1.5], azimuth: [0.42, 0.12, -0.16, 0.3][i], elevation: [0.2, 0.13, 0.12, 0.16][i], span: [14.5, 12.5] };
		case "projects":
			return { target: [TRAIN_X + WAGON_X[i], 2.8, TRACK_Z], azimuth: [0.3, -0.26, 0.2, 0.3, -0.24, -0.38][i], elevation: [0.12, 0.34, 0.2, 0.15, 0.24, 0.17][i], span: [8.4, 6.2] };
		case "skills":
			return { target: [STOVE_X[i], 6.9, 0.5], azimuth: [-0.3, -0.12, 0.12, 0.3][i], elevation: 0.2, span: [12, 16.5] };
		case "contact":
			return { target: [HEADFRAME_X - 1, 8.4, 0], azimuth: -0.3, elevation: 0.2, span: [19, 20] };
	}
}

/** Downloads and decodes a picture off the main thread. */
async function loadPicture(url: string) {
	const loader = new THREE.ImageBitmapLoader();
	loader.setOptions({ imageOrientation: "flipY", premultiplyAlpha: "none", colorSpaceConversion: "none" });
	const texture = new THREE.Texture(await loader.loadAsync(url));
	texture.flipY = false;
	texture.colorSpace = THREE.SRGBColorSpace;
	texture.needsUpdate = true;
	return texture;
}

/** Tone mapping and colour conversion, as every built-in material does it. */
const FINISH = "#include <tonemapping_fragment>\n#include <colorspace_fragment>";

/** The painted walls. Each shows only from inside, so the camera can stand behind one and look through it. */
function createWalls(first: THREE.Texture) {
	const uniforms = { day: { value: first }, night: { value: first }, blend: { value: 0 }, zenith: { value: new THREE.Color() } };
	const material = new THREE.ShaderMaterial({
		uniforms,
		vertexShader: `
			varying vec2 vWall;
			attribute vec2 wall;
			void main() {
				vWall = wall;
				gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
			}`,
		fragmentShader: `
			uniform sampler2D day;
			uniform sampler2D night;
			uniform float blend;
			uniform vec3 zenith;
			varying vec2 vWall;
			void main() {
				vec2 uv = vec2(1.0 - abs(1.0 - abs(vWall.x)), clamp(abs(vWall.y), 0.002, 0.996));
				vec3 color = mix(texture2D(day, uv).rgb, texture2D(night, uv).rgb, blend);
				// The sky above the walls is this one colour, so the top edge disappears.
				color = mix(color, zenith, smoothstep(0.62, 0.94, vWall.y));
				gl_FragColor = vec4(color, 1.0);
				${FINISH}
			}`,
	});
	// Once around, starting from the middle of the front.
	const { right, back, front, top, corner } = WALLS;
	const path: [number, number][] = [[0, front]];
	for (const [x, z, from] of [[-1, front, 0.5], [-1, back, 1], [1, back, 1.5], [1, front, 2]]) {
		const centre = [x * (right - corner), z - Math.sign(z) * corner];
		for (let i = 0; i <= 12; i++) {
			const angle = (from + i / 24) * Math.PI;
			path.push([centre[0] + Math.cos(angle) * corner, centre[1] + Math.sin(angle) * corner]);
		}
	}
	path.push([0, front]);
	const along = [0];
	for (let i = 1; i < path.length; i++) along.push(along[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
	const length = along[along.length - 1];
	const positions: number[] = [];
	const coordinates: number[] = [];
	const faces: number[] = [];
	path.forEach(([x, z], i) => {
		// The picture and its mirror image meet at both ends, which closes the ring.
		const u = 0.5 + (along[i] / length - 0.5) * 2;
		positions.push(x, 0, z, x, top, z);
		coordinates.push(u, -0.12, u, top / 33 - 0.12);
		if (i > 0) faces.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2, i * 2 + 1, i * 2 - 1);
	});
	const geometry = new THREE.BufferGeometry();
	geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
	geometry.setAttribute("wall", new THREE.Float32BufferAttribute(coordinates, 2));
	geometry.setIndex(faces);
	const mesh = new THREE.Mesh(geometry, material);
	return { mesh, uniforms };
}

function preparePanorama(texture: THREE.Texture) {
	texture.generateMipmaps = false;
	texture.minFilter = THREE.LinearFilter;
	return texture;
}

/** Lets the browser handle input and paint before the next slice of work. */
const breathe = () => new Promise<void>((resolve) => setTimeout(resolve));

/**
 * Builds the scene in small slices and resolves once it can be drawn smoothly,
 * so loading never freezes the page or the opening camera flight.
 */
export async function createWorld(options: WorldOptions) {
	const { canvas, reducedMotion } = options;
	const coarse = window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 760;

	const renderer = new THREE.WebGLRenderer({ canvas, antialias: coarse, powerPreference: "high-performance" });
	renderer.shadowMap.enabled = true;
	renderer.shadowMap.type = THREE.PCFShadowMap;
	// Neutral keeps the painted colours as they were painted.
	renderer.toneMapping = THREE.NeutralToneMapping;
	// Checking for shader errors forces the browser to wait for every compile.
	renderer.debug.checkShaderErrors = false;

	const scene = new THREE.Scene();
	const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 1400);

	const { onProgress } = options;
	onProgress(0.15);
	const pictures = Promise.all([options.night ? nightUrl : dayUrl, treesUrl, grassUrl, yardUrl].map(loadPicture));
	// The other half of the day can be missing: the switch then keeps the sky as it is.
	const otherPicture = loadPicture(options.night ? dayUrl : nightUrl).catch(() => null);

	// Models
	const materials = createMaterials();
	await breathe();
	const furnace = buildFurnace(materials);
	await breathe();
	const stoves = buildStoves(materials);
	const headframe = buildHeadframe(materials);
	await breathe();
	const train = buildTrain(materials, [furnace.group, stoves.group, headframe.group]);
	await breathe();
	const life = createLife(materials, train.group);
	await breathe();
	const player = createPlayer(materials, reducedMotion);
	const signposts = createSignposts(materials, options.names);
	signposts.setLanguage(options.language);
	const floorPanel = createFloorPanel(materials, options.floors);
	floorPanel.setLanguage(options.language);
	furnace.lift.add(floorPanel.group);
	/** The button in the middle of the view. */
	let aimed: number | null = null;
	await breathe();
	onProgress(0.35);
	const [panorama, trees, grass, yard] = await pictures;
	onProgress(0.45);
	const surroundings = buildSurroundings(materials, { trees, grass, yard });
	scene.add(furnace.group, stoves.group, headframe.group, train.group, surroundings.group, buildDetails(materials), life.group, player.marker, signposts.group, player.hands.receiver, player.hands.cord, camera);
	camera.add(player.hands.arm);
	surroundings.front.visible = false;
	await breathe();
	const sky = createWalls(preparePanorama(panorama));
	const above = new THREE.Mesh(new THREE.SphereGeometry(600, 12, 8), new THREE.MeshBasicMaterial({ side: THREE.BackSide, depthWrite: false }));
	above.frustumCulled = false;
	above.renderOrder = -1;
	scene.add(sky.mesh, above);

	// Light
	const hemisphere = new THREE.HemisphereLight();
	const sun = new THREE.DirectionalLight();
	sun.position.set(-38, 40, 46);
	sun.castShadow = true;
	sun.shadow.mapSize.setScalar(coarse ? 1024 : 2048);
	sun.shadow.normalBias = 0.12;
	sun.shadow.bias = -0.0004;
	Object.assign(sun.shadow.camera, { left: -48, right: 42, top: 38, bottom: -34, near: 1, far: 150 });
	const furnaceLight = new THREE.PointLight("#ff7a2e", 0, 32, 1.8);
	furnaceLight.position.set(1, 3.6, 6.4);
	const focusLight = new THREE.PointLight("#ffc98a", 0, 34, 1.8);
	focusLight.position.set(0, 20, 14);
	scene.add(hemisphere, sun, furnaceLight, focusLight);

	// Smoke: chunky puffs that drift downwind and shrink away.
	const chimneys: V3[] = [[15.8, 25.4, -7], [3, 27.4, -16], [10, 31.4, -16.5], [17.4, 26.4, -16], [-4, 24.4, -17]];
	const PUFFS = 12;
	const smoke = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), materials.smoke, chimneys.length * PUFFS);
	smoke.frustumCulled = false;
	scene.add(smoke);

	// Sparks from the tap hole.
	const SPARKS = coarse ? 90 : 190;
	const sparkPositions = new Float32Array(SPARKS * 3).fill(-50);
	const sparkVelocity = new Float32Array(SPARKS * 3);
	const sparkLife = new Float32Array(SPARKS);
	const sparkGeometry = new THREE.BufferGeometry();
	sparkGeometry.setAttribute("position", new THREE.BufferAttribute(sparkPositions, 3));
	const sparks = new THREE.Points(
		sparkGeometry,
		new THREE.PointsMaterial({ color: "#ffa030", size: 0.2, sizeAttenuation: true }),
	);
	sparks.frustumCulled = false;
	scene.add(sparks);

	// Birds
	const birdShape = new THREE.BufferGeometry();
	birdShape.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0.35, 0, 0, -0.35, 1.3, 0.35, -0.1, 0, 0, -0.35, 0, 0, 0.35, -1.3, 0.35, -0.1], 3));
	birdShape.computeVertexNormals();
	const birdMaterial = new THREE.MeshBasicMaterial({ color: "#24424c", side: THREE.DoubleSide });
	const birds = Array.from({ length: 7 }, () => {
		const bird = new THREE.Mesh(birdShape, birdMaterial);
		scene.add(bird);
		return bird;
	});

	// Invisible boxes that make each landmark easy to hit.
	const picks: THREE.Object3D[] = [];
	const pickMaterial = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
	const pickBox = (section: Section, index: number, size: V3, at: V3, parent: THREE.Object3D) => {
		const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), pickMaterial);
		mesh.position.set(...at);
		mesh.userData = { section, index };
		mesh.layers.set(1);
		parent.add(mesh);
		picks.push(mesh);
	};
	LEVELS.forEach((y, i) => pickBox("experience", i, i === 0 ? [9.6, 16.5, 9.6] : [9.6, 4, 9.6], [0, i === 0 ? y + 7.8 : y + 1.6, 0], scene));
	STOVE_X.forEach((x, i) => pickBox("skills", i, [4.1, 14, 5], [x, 7, 0.6], scene));
	WAGON_X.forEach((x, i) => pickBox("projects", i, [5.8, 4.6, 3], [x, 2.6, 0], train.group));
	pickBox("contact", 0, [8, 18, 8], [HEADFRAME_X - 1, 9, 0], scene);
	pickBox("contact", 0, [8, 6, 8], [HEADFRAME_X - 13, 3, 0], scene);
	for (const { egg, parent, size, at } of life.eggs) {
		pickBox("projects", 0, size, at, parent);
		picks[picks.length - 1].userData = { egg };
	}
	const raycaster = new THREE.Raycaster();
	raycaster.layers.set(1);

	// State
	let stop: Stop = null;
	let playing = false;
	let zoom = 1;
	let shownAction = "null";
	let night = options.night;
	let insets: Insets = { top: 0, right: 0, bottom: 0, left: 0 };
	let width = 1;
	let height = 1;
	let spin = 0;
	let burstLeft = 0;
	let running = true;
	let resting = false;
	let frame = 0;
	let hovered: Section | null = null;
	const pointer = new THREE.Vector2(0, 0);
	const drag = { active: false, id: 0, moved: 0, x: 0, y: 0, azimuth: 0, elevation: 0 };

	const initial = viewFor(null);
	const smoothTime = reducedMotion ? 0.0001 : 0.62;
	const cam = {
		x: new Smooth(initial.target[0], smoothTime),
		y: new Smooth(initial.target[1] + (reducedMotion ? 0 : 8), smoothTime),
		z: new Smooth(initial.target[2], smoothTime),
		azimuth: new Smooth(reducedMotion ? initial.azimuth : -0.5, smoothTime * 1.15),
		elevation: new Smooth(reducedMotion ? initial.elevation : 0.3, smoothTime),
		distance: new Smooth(reducedMotion ? 90 : 34, smoothTime * 1.1),
		shiftX: new Smooth(0, smoothTime),
		shiftY: new Smooth(0, smoothTime),
	};
	const mix = new Smooth(night ? 1 : 0, reducedMotion ? 0.0001 : 0.8);
	const trainX = new Smooth(TRAIN_X, reducedMotion ? 0.0001 : 0.6);
	/** 0 is the guided camera, 1 is the visitor's own eyes. */
	const eyes = new Smooth(0, reducedMotion ? 0.0001 : 0.5);
	const guided = { position: new THREE.Vector3(), direction: new THREE.Vector3() };
	/** How far the head has to turn between the two, kept so that it never changes its mind on the way. */
	let swing = 0;
	const heat = LEVELS.map(() => new Smooth(0, 0.35));
	const gaugeHeat = STOVE_X.map(() => new Smooth(0.16, 0.55));
	const parallaxX = new Smooth(0, 0.5);
	const parallaxY = new Smooth(0, 0.5);
	const dragX = new Smooth(0, 0.22);
	const dragY = new Smooth(0, 0.22);
	const focus = new THREE.Vector3(0, 20, 14);

	// Post-processing
	let composer: EffectComposer | null = null;
	let bloom: UnrealBloomPass | null = null;
	if (!coarse) {
		const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
		composer = new EffectComposer(renderer, target);
		composer.addPass(new RenderPass(scene, camera));
		bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.5, 0.55, 1);
		composer.addPass(bloom);
		composer.addPass(new OutputPass());
	}

	let pixelRatio = Math.min(window.devicePixelRatio, coarse ? 1.75 : 1.6);
	const applySize = () => {
		width = canvas.clientWidth || 1;
		height = canvas.clientHeight || 1;
		renderer.setPixelRatio(pixelRatio);
		renderer.setSize(width, height, false);
		composer?.setPixelRatio(pixelRatio);
		composer?.setSize(width, height);
		// Glow is soft anyway, so half resolution looks the same and costs a quarter.
		bloom?.setSize((width * pixelRatio) / 2, (height * pixelRatio) / 2);
		camera.aspect = width / height;
	};
	const observer = new ResizeObserver(applySize);
	observer.observe(canvas);
	applySize();

	// Pointer
	const pickAt = (clientX: number, clientY: number) => {
		const rect = canvas.getBoundingClientRect();
		const ndc = new THREE.Vector2(((clientX - rect.left) / rect.width) * 2 - 1, 1 - ((clientY - rect.top) / rect.height) * 2);
		raycaster.setFromCamera(ndc, camera);
		const hits = raycaster.intersectObjects(picks, false).filter((hit) => hit.object.userData.egg !== "ufo" || life.ufo.visible);
		const best = hits.find((hit) => hit.object.userData.egg) ?? hits[0];
		return best?.object.userData as { section?: Section; index: number; egg?: Egg } | undefined;
	};
	const hover = (section: Section | null, clickable = section !== null) => {
		canvas.style.cursor = clickable ? "pointer" : "grab";
		if (section === hovered) return;
		hovered = section;
		options.onHover(section);
	};
	const findEgg = (egg: Egg) => {
		life.react(egg);
		if (egg === "whistle") burstLeft = 0.6;
		options.onEgg(egg);
	};
	/** Does what the prompt says. In the lift, a floor can be chosen. */
	const act = (floor?: number) => {
		const action = playing && !stop ? player.action : null;
		if (!action || (floor !== undefined && action.kind !== "lift")) return;
		switch (action.kind) {
			case "lift":
				floor ??= aimed ?? undefined;
				if (floor !== undefined) player.press(floor, () => floorPanel.spot(floor!), floor !== aimed, () => floorPanel.press(floor!));
				return;
			case "trolley":
				return player.rideTrolley(action.up);
			case "egg":
				if (action.egg === "cat") player.pet();
				if (action.egg === "ufo") player.greet(() => life.ufo.position, true);
				return findEgg(action.egg);
			case "stop":
				if (action.section === "contact")
					return player.call(() => {
						onTheSpot = true;
						options.onPick("contact", 0);
					});
				onTheSpot = true;
				return options.onPick(action.section, action.index);
			case "talk":
				player.greet(() => new THREE.Vector3(TALKERS[action.index][0], 1.8, TALKERS[action.index][1]));
				life.greet(action.index);
				return options.onTalk(action.index);
			case "cv":
				options.onTakeCv();
				return player.takeCv(options.onCv);
		}
	};
	/** The visitor asked for the next stop where they stand, rather than through the menu. */
	let onTheSpot = false;
	// In first person the mouse turns the head until Escape. Everywhere else the cursor is left alone. Touch screens drag.
	const mouse = window.matchMedia("(pointer: fine)").matches;
	const locked = () => document.pointerLockElement === canvas;
	const lock = () => {
		if (!mouse || locked()) return;
		// If the browser refuses, dragging still works and the next click tries again.
		Promise.resolve(canvas.requestPointerLock?.()).catch(() => undefined);
	};
	const unlock = () => {
		if (locked()) document.exitPointerLock();
	};
	/** Closing a panel with Escape must not end the walk as well, so the mouse is taken back only once that key is up. */
	let escapeDown = false;
	let closedAt = -Infinity;
	const onEscapeKey = (e: KeyboardEvent) => {
		if (e.key !== "Escape") return;
		const released = escapeDown && e.type === "keyup";
		escapeDown = e.type === "keydown";
		if (released && performance.now() - closedAt < 5000) setTimeout(resume, 60);
	};
	const resume = () => {
		if (running && playing && !stop && !resting && !escapeDown) lock();
	};
	window.addEventListener("keydown", onEscapeKey, true);
	window.addEventListener("keyup", onEscapeKey, true);
	const onLock = () => {
		Object.assign(drag, { active: false });
		Object.assign(gazing, { yaw: 0, pitch: 0 });
		if (locked()) {
			if (!playing || stop || resting) unlock();
			return;
		}
		// The browser keeps Escape to itself and just lets go of the mouse. Switching windows does that too, but shouldn't end the walk.
		if (performance.now() - closedAt < 700) return;
		setTimeout(() => {
			if (running && playing && !stop && !resting && !locked() && document.hasFocus()) options.onEscape();
		}, 80);
	};
	document.addEventListener("pointerlockchange", onLock);
	/** Mouse movement still to be turned into looking around, spread over a few frames so it feels smooth. */
	const gazing = { yaw: 0, pitch: 0 };
	const updateGaze = (dt: number) => {
		const share = reducedMotion ? 1 : 1 - Math.exp(-dt * 30);
		const [yaw, pitch] = [gazing.yaw * share, gazing.pitch * share];
		gazing.yaw -= yaw;
		gazing.pitch -= pitch;
		if (Math.abs(yaw) + Math.abs(pitch) > 0.00001) player.turn(yaw, pitch);
	};
	const onDown = (e: PointerEvent) => {
		if (e.button !== 0) return;
		if (locked()) return act();
		if (drag.active && e.pointerId !== drag.id) return;
		Object.assign(drag, { active: true, id: e.pointerId, moved: 0, x: e.clientX, y: e.clientY });
		canvas.setPointerCapture(e.pointerId);
	};
	const onMove = (e: PointerEvent) => {
		if (locked()) {
			// Some browsers now and then report one enormous jump.
			const [mx, my] = [e.movementX, e.movementY];
			if (Math.abs(mx) > 400 || Math.abs(my) > 400) return;
			gazing.yaw -= mx * 0.0023;
			gazing.pitch -= my * 0.0021;
			return;
		}
		// The button was let go where we couldn't see it.
		if (drag.active && e.pointerId === drag.id && e.buttons === 0) onLost();
		if (e.pointerType === "mouse") pointer.set((e.clientX / width) * 2 - 1, (e.clientY / height) * 2 - 1);
		if (drag.active && e.pointerId !== drag.id) return;
		if (drag.active) {
			const dx = e.clientX - drag.x;
			const dy = e.clientY - drag.y;
			drag.x = e.clientX;
			drag.y = e.clientY;
			drag.moved += Math.abs(dx) + Math.abs(dy);
			if (playing) player.turn(dx * 0.0042, dy * 0.0036);
			else {
				const turn = stop ? 0.9 : 0.16;
				drag.azimuth = THREE.MathUtils.clamp(drag.azimuth - dx * 0.0045, -turn, turn);
				drag.elevation = THREE.MathUtils.clamp(drag.elevation + dy * 0.003, -0.12, stop ? 0.75 : 0.2);
			}
			if (drag.moved > 6) canvas.style.cursor = "grabbing";
		} else if (e.pointerType === "mouse") {
			const hit = pickAt(e.clientX, e.clientY);
			if (playing) hover(null);
			else hover(hit?.section ?? null, hit !== undefined);
		}
	};
	const onUp = (e: PointerEvent) => {
		if (!drag.active || e.pointerId !== drag.id) return;
		drag.active = false;
		canvas.style.cursor = hovered ? "pointer" : "grab";
		if (e.type === "pointerup" && drag.moved < 7) {
			const hit = pickAt(e.clientX, e.clientY);
			// Without the mouse captured, or by touch, the buttons in the lift are clicked directly.
			const floor = playing && !stop && player.action?.kind === "lift" ? floorPanel.find(raycaster) : null;
			if (floor !== null) act(floor);
			else if (hit?.egg) findEgg(hit.egg);
			else if (playing && !stop) lock();
			else if (hit?.section && !playing) options.onPick(hit.section, hit.index);
		}
	};
	const onLost = () => {
		drag.active = false;
		canvas.style.cursor = hovered ? "pointer" : "grab";
	};
	const onLeave = () => hover(null);
	canvas.addEventListener("pointerdown", onDown);
	canvas.addEventListener("pointermove", onMove);
	canvas.addEventListener("pointerup", onUp);
	canvas.addEventListener("pointercancel", onUp);
	canvas.addEventListener("lostpointercapture", onLost);
	canvas.addEventListener("pointerleave", onLeave);
	canvas.style.cursor = "grab";

	// Per-frame updates
	const a = new THREE.Color();
	const b = new THREE.Color();
	const blend = (target: THREE.Color, day: string, dark: string, k: number) => target.copy(a.set(day).lerp(b.set(dark), k));
	const applyLight = (k: number) => {
		const n = (key: "sunPower" | "ambient" | "lamp" | "furnace" | "focus") => DAY[key] + (NIGHT[key] - DAY[key]) * k;
		blend(above.material.color, DAY.zenith, NIGHT.zenith, k);
		sky.uniforms.zenith.value.copy(above.material.color);
		blend(sun.color, DAY.sun, NIGHT.sun, k);
		blend(hemisphere.color, DAY.sky, NIGHT.sky, k);
		blend(hemisphere.groundColor, DAY.bounce, NIGHT.bounce, k);
		sun.intensity = n("sunPower");
		hemisphere.intensity = n("ambient");
		sky.uniforms.blend.value = k;
		materials.lamp.emissiveIntensity = n("lamp");
		signposts.setNight(k);
		if (bloom) bloom.strength = 0.2 + 0.16 * k;
		return { furnace: n("furnace"), focus: n("focus") };
	};

	const matrix = new THREE.Matrix4();
	const quaternion = new THREE.Quaternion();
	const position = new THREE.Vector3();
	const scale = new THREE.Vector3();
	const updateSmoke = (time: number) => {
		chimneys.forEach(([x, y, z], c) => {
			for (let p = 0; p < PUFFS; p++) {
				const life = (time * 0.052 + p / PUFFS + c * 0.137) % 1;
				const swell = Math.sin(Math.min(life * 1.25, 1) * Math.PI * 0.5) * (1 - life ** 4);
				const s = (0.55 + swell * 2.5) * (1 - life ** 3);
				position.set(x + life * life * 17 + Math.sin(p * 2.4 + time * 0.3) * life, y + life * 11, z + Math.sin(p * 1.7) * life * 2);
				quaternion.setFromEuler(new THREE.Euler(p, time * 0.15 + p, 0));
				smoke.setMatrixAt(c * PUFFS + p, matrix.compose(position, quaternion, scale.setScalar(s)));
			}
		});
		smoke.instanceMatrix.needsUpdate = true;
	};
	const updateSparks = (dt: number) => {
		let budget = burstLeft > 0 ? 9 : Math.random() < dt * 32 ? 1 : 0;
		if (burstLeft > 0) burstLeft -= dt;
		for (let i = 0; i < SPARKS; i++) {
			const j = i * 3;
			if (sparkLife[i] <= 0) {
				if (budget-- <= 0) {
					sparkPositions[j + 1] = -50;
					continue;
				}
				const power = burstLeft > 0 ? 1.7 : 1;
				sparkLife[i] = 0.7 + Math.random() * 1.1;
				sparkPositions.set([1 + (Math.random() - 0.5) * 0.7, 1.7, 2.8 + Math.random() * 0.5], j);
				sparkVelocity.set([(Math.random() - 0.5) * 6.5 * power, (3 + Math.random() * 6.5) * power, (1.5 + Math.random() * 5) * power], j);
			}
			sparkLife[i] -= dt;
			sparkVelocity[j + 1] -= 11 * dt;
			for (let k = 0; k < 3; k++) sparkPositions[j + k] += sparkVelocity[j + k] * dt;
			if (sparkPositions[j + 1] < 0.2) sparkLife[i] = 0;
		}
		sparkGeometry.attributes.position.needsUpdate = true;
	};

	// Sign widths are cached: reading them every frame would force a page layout.
	const labelWidths = new Map<Element, number>();
	const labelObserver = new ResizeObserver((entries) => {
		for (const entry of entries) labelWidths.set(entry.target, entry.borderBoxSize[0].inlineSize);
	});
	const projected = new THREE.Vector3();
	const updateLabels = () => {
		// On foot, the signposts show the way instead.
		if (stop || playing) return;
		const labels = options.labels();
		for (const key of Object.keys(LABEL_ANCHORS) as Section[]) {
			const element = labels[key];
			if (!element) continue;
			// They wait until the camera is nearly back from a walk.
			element.style.visibility = eyes.value > 0.25 ? "hidden" : "";
			projected.set(...LABEL_ANCHORS[key]);
			projected.project(camera);
			if (projected.z > 1) projected.multiplyScalar(-1);
			if (!labelWidths.has(element)) {
				labelWidths.set(element, element.offsetWidth);
				labelObserver.observe(element);
			}
			const half = labelWidths.get(element)! / 2 + 10;
			const x = THREE.MathUtils.clamp((projected.x * 0.5 + 0.5) * width, half, width - half);
			const y = (0.5 - projected.y * 0.5) * height;
			element.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
		}
	};

	let last = performance.now();
	let elapsed = 0;
	let slow = 0;
	let shadowTurn = false;
	/** While the page is still covered, frames are drawn but time stands still. */
	let warming: { since: number; steady: number; done: () => void } | null = null;
	const step = (now: number) => {
		if (!running) return;
		frame = requestAnimationFrame(step);
		const raw = (now - last) / 1000;
		last = now;
		const dt = warming ? 0 : Math.min(raw, 0.05);
		if (!reducedMotion) elapsed += dt;

		// Trade resolution for smoothness when the device can't keep up.
		slow = raw > 0.03 && raw < 0.25 ? slow + 1 : Math.max(0, slow - 0.5);
		if (slow > 45 && pixelRatio > 0.8) {
			pixelRatio = Math.max(0.75, pixelRatio * 0.78);
			slow = 0;
			applySize();
		}

		const k = mix.to(night ? 1 : 0, dt);
		const power = applyLight(k);

		// Structures
		const section = stop?.section;
		const index = stop?.index ?? 0;
		heat.forEach((h, i) => {
			const on = section === "experience" ? (index === i ? 1 : 0) : hovered === "experience" && !stop ? 0.7 : 0.05 + k * 0.12;
			const v = h.to(on, dt);
			furnace.rings[i].material.color.copy(COLD).lerp(HOT, v).multiplyScalar(0.8 + v * 0.2);
		});
		gaugeHeat.forEach((h, i) => {
			const on = section === "skills" ? (index === i ? 1 : 0.1) : hovered === "skills" && !stop ? 0.8 : 0.26 + 0.12 * Math.sin(elapsed * 0.8 + i * 1.9);
			const v = Math.max(0.02, h.to(on, dt));
			stoves.gauges[i].scale.y = v;
			stoves.gauges[i].material.color.copy(HOT).multiplyScalar(0.8 + v * 0.2);
		});
		const onFoot = playing && !stop;
		if (onFoot) updateGaze(dt);
		if (playing) player.update(dt, life.ufoHovers());
		const lift = life.update(elapsed, reducedMotion ? 0.05 : dt, stop, k, playing ? player : null);
		furnace.setLift(playing ? player.lift : lift);
		furnace.liftMat.color.set("#ffd58a").multiplyScalar(0.9 + k * 0.5);
		const climb = 0.5 - 0.5 * Math.cos(elapsed * 0.34);
		if (playing) furnace.skip.position.set(...player.trolley);
		else furnace.skip.position.set(...trolleyAt(climb));
		const choosing = onFoot && player.action?.kind === "lift" ? player.action : null;
		aimed = null;
		if (choosing && mouse) {
			raycaster.setFromCamera(MIDDLE, camera);
			const floor = floorPanel.find(raycaster);
			if (floor !== choosing.floor) aimed = floor;
		}
		floorPanel.update(dt, choosing ? aimed : playing && player.area === "lift" ? player.liftFloor : null, choosing?.floor ?? null, k);
		const action = choosing ? { ...choosing, aimed } : onFoot ? player.action : null;
		const next = JSON.stringify(action);
		if (next !== shownAction) {
			shownAction = next;
			options.onAction(action);
		}

		spin = Math.max(0, spin - dt * 0.45);
		headframe.wheels.rotation.z -= reducedMotion ? 0 : dt * ((section === "contact" || hovered === "contact" ? 1.7 : 0.55) + spin * 9);

		const wagon = hovered === "projects" && !stop && !playing ? TRAIN_X + 1.2 : TRAIN_X;
		const before = trainX.value;
		train.group.position.x = trainX.to(wagon, dt);
		train.animate(elapsed);
		train.group.position.y = Math.min(Math.abs(trainX.value - before) * 0.06, 0.03) * Math.sin(elapsed * 40);

		updateSmoke(elapsed + 40);
		if (!reducedMotion) updateSparks(dt);
		birds.forEach((bird, i) => {
			const t = elapsed * 0.09 + i * 0.13 + (i % 2) * 0.05;
			bird.position.set(Math.cos(t) * (20 + i * 1.6) - 2, 26 + i * 1.1 + Math.sin(t * 3) * 1.5, Math.sin(t) * 9 - 8);
			bird.rotation.set(0, -t + Math.PI, 0);
			bird.scale.set(0.62, 0.62 * (0.4 + Math.sin(elapsed * 7 + i * 2)), 0.62);
			bird.visible = k < 0.6;
		});

		// Camera
		const view = viewFor(playing ? null : stop);
		const freeW = Math.max(width - insets.left - insets.right, 120);
		const freeH = Math.max(height - insets.top - insets.bottom, 120);
		const tan = 2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2));
		const fit = Math.max((view.span[1] * height) / freeH, (view.span[0] * height) / freeW) / tan;
		// Wide windows come closer instead of showing where the painted walls end.
		const widest = WALLS.front - 22 + ((WALLS.right - 7) * height) / (tan * (0.5 + Math.abs(insets.right - insets.left) / 2 / width) * width);
		const distance = stop && !playing ? fit : Math.min(fit * (width < height ? 0.78 : 1), widest);
		if (!drag.active) {
			const settle = Math.exp(-dt * (stop ? 0.9 : 0.25));
			drag.azimuth *= settle;
			drag.elevation *= settle;
		}
		const still = reducedMotion ? 0 : 1;
		const drift = still * 0.03 * Math.sin(elapsed * 0.17);
		const px = parallaxX.to(still * pointer.x * 0.05, dt);
		const py = parallaxY.to(still * pointer.y * 0.035, dt);
		const azimuth = cam.azimuth.to(view.azimuth, dt) + dragX.to(drag.azimuth, dt) + drift + px;
		const elevation = Math.max(0.015, cam.elevation.to(view.elevation, dt) + dragY.to(drag.elevation, dt) + py);
		const r = cam.distance.to(distance, dt);
		const tx = cam.x.to(view.target[0], dt);
		const ty = cam.y.to(view.target[1], dt);
		const tz = cam.z.to(view.target[2], dt);
		camera.position.set(
			tx + r * Math.sin(azimuth) * Math.cos(elevation),
			Math.max(1.2, ty + r * Math.sin(elevation)),
			tz + r * Math.cos(azimuth) * Math.cos(elevation),
		);
		camera.lookAt(tx, ty, tz);
		const e = eyes.to(playing ? 1 : 0, dt);
		if (e > 0.0005) {
			guided.position.copy(camera.position);
			camera.getWorldDirection(guided.direction);
			const yaw = Math.atan2(-guided.direction.x, -guided.direction.z);
			const pitch = Math.asin(guided.direction.y);
			player.see(camera);
			const own = camera.rotation;
			const apart = own.y - yaw - (e > 0.97 ? 0 : swing);
			swing = own.y - yaw - Math.round(apart / (Math.PI * 2)) * Math.PI * 2;
			// The guided camera stands outside the painted walls, which can only be seen through while
			// looking at the works. So the head turns first, and only then does the camera pull back.
			const away = 1 - e;
			const hurry = Math.min(1, Math.abs(swing) / (Math.PI / 2));
			const turned = THREE.MathUtils.lerp(away, THREE.MathUtils.smoothstep(away, 0, 0.55), hurry);
			const moved = THREE.MathUtils.lerp(away, Math.max(0, (away - 0.15) / 0.85) ** 1.6, hurry);
			// From the ground it goes up over the train, from a platform or the lift straight out.
			const out = player.area === "ground" ? { up: 12, front: 2 } : { up: 0, front: 10 };
			const [start, half, end] = [(1 - moved) ** 2, 2 * moved * (1 - moved), moved ** 2];
			const { x, y, z } = camera.position;
			camera.position.set(
				x * (start + half) + guided.position.x * end,
				y * start + (y + out.up) * half + guided.position.y * end,
				z * start + (z + out.front) * half + guided.position.z * end,
			);
			camera.rotation.set(THREE.MathUtils.lerp(own.x, pitch, turned), yaw + swing * (1 - turned), own.z * e, "YXZ");
			surroundings.front.visible = e > 0.9 || Math.abs(swing * (1 - turned)) > 0.6;
		} else {
			swing = 0;
			surroundings.front.visible = false;
		}
		camera.fov = FOV + ((width < height ? 82 : 64) * zoom - FOV) * e;
		camera.near = e > 0.5 ? 0.12 : 1;
		const sx = cam.shiftX.to((insets.right - insets.left) / 2 / width, dt);
		const sy = cam.shiftY.to((insets.bottom - insets.top) / 2 / height, dt);
		camera.setViewOffset(width, height, sx * width, sy * height, width, height);
		camera.updateMatrixWorld();
		player.hands.cord.visible = playing;
		if (playing) player.reach(dt, camera);
		player.hands.arm.visible &&= e > 0.9;
		above.position.copy(camera.position);
		surroundings.faceCamera(e > 0.0005 ? camera.rotation.y : azimuth);
		const flicker = reducedMotion ? 1 : 0.86 + 0.14 * Math.sin(elapsed * 9) * Math.sin(elapsed * 5.3);
		// The lights are set for the view from afar. Standing next to them, a fraction is plenty.
		furnaceLight.intensity = power.furnace * flicker * (1 - 0.72 * e);
		if (bloom) bloom.strength *= 1 - 0.55 * e;
		if (playing) focus.set(player.x, player.y + 4, player.z);
		else focus.set(tx + Math.sin(azimuth) * 9 + 3, ty + 4, tz + 9);
		focusLight.position.lerp(focus, 1 - Math.exp(-dt * 4));
		focusLight.intensity = playing ? power.focus * 0.05 : stop ? power.focus : 0;

		updateLabels();
		// Shadows move slowly enough to redraw on every other frame.
		shadowTurn = !shadowTurn;
		renderer.shadowMap.needsUpdate = shadowTurn;
		if (composer) composer.render(dt);
		else renderer.render(scene, camera);

		if (warming) {
			warming.steady = raw < 0.025 ? warming.steady + 1 : 0;
			if (warming.steady >= 10 || now - warming.since > 1200) {
				warming.done();
				warming = null;
			}
		}
	};
	const start = () => {
		last = performance.now();
		frame = requestAnimationFrame(step);
	};
	const onVisibility = () => {
		cancelAnimationFrame(frame);
		if (!document.hidden && running && !resting) start();
	};

	// Compile materials in the background, for the target they will be drawn to.
	applyLight(mix.value);
	camera.position.set(0, 40, 200);
	camera.lookAt(0, 10, 0);
	camera.updateProjectionMatrix();
	renderer.setRenderTarget(composer?.readBuffer ?? null);
	onProgress(0.5);
	await renderer.compileAsync(scene, camera);
	onProgress(0.7);
	if (bloom) {
		const passes = new THREE.Scene();
		const quad = new THREE.PlaneGeometry(2, 2);
		for (const material of [bloom.materialHighPassFilter, ...bloom.separableBlurMaterials, bloom.compositeMaterial]) {
			passes.add(new THREE.Mesh(quad, material));
		}
		await renderer.compileAsync(passes, camera);
		quad.dispose();
	}
	renderer.setRenderTarget(null);

	// Upload the models one at a time, including those that only show up later, such as everything
	// around the meadow that is seen on foot. The canvas is still hidden at this point.
	const hidden: THREE.Object3D[] = [];
	scene.traverse((object) => {
		if (!object.visible) hidden.push(object);
	});
	for (const object of hidden) object.visible = true;
	const solids: THREE.Mesh[] = [];
	scene.traverse((object) => {
		if (object instanceof THREE.Mesh && object.layers.test(camera.layers)) solids.push(object);
	});
	for (const mesh of solids) mesh.visible = false;
	let sliceStart = performance.now();
	for (const [i, mesh] of solids.entries()) {
		mesh.visible = true;
		const culled = mesh.frustumCulled;
		mesh.frustumCulled = false;
		renderer.setRenderTarget(composer?.readBuffer ?? null);
		renderer.render(scene, camera);
		mesh.frustumCulled = culled;
		mesh.visible = false;
		if (performance.now() - sliceStart > 8) {
			onProgress(0.7 + (0.22 * i) / solids.length);
			await breathe();
			sliceStart = performance.now();
		}
	}
	for (const mesh of solids) mesh.visible = true;
	for (const object of hidden) object.visible = false;
	const other = await otherPicture;
	if (other) {
		renderer.initTexture(preparePanorama(other));
		sky.uniforms[options.night ? "day" : "night"].value = other;
	}
	onProgress(0.95);
	renderer.setRenderTarget(null);
	composer?.render(0);
	await breathe();

	renderer.shadowMap.autoUpdate = false;

	document.addEventListener("visibilitychange", onVisibility);
	// The first real frames are the slowest ones, so they are drawn before anyone looks.
	if (!document.hidden) {
		const steady = new Promise<void>((done) => {
			warming = { since: performance.now(), steady: 0, done };
		});
		start();
		await steady;
	}
	onProgress(1);

	return {
		setStop(next: Stop) {
			if (next?.section !== stop?.section || next?.index !== stop?.index) {
				drag.azimuth = 0;
				drag.elevation = 0;
				if (next?.section === "experience") burstLeft = 0.35;
				if (playing) player.visit(next, onTheSpot);
				onTheSpot = false;
			}
			if (stop && !next) closedAt = performance.now();
			stop = next;
			// Reading needs the cursor back.
			if (stop || !playing) unlock();
			else resume();
		},
		/** Hands the works over to the visitor, or back to the guided view. */
		setPlaying(value: boolean) {
			if (value === playing) return;
			playing = value;
			// Turning all the way round takes a little longer.
			if (!reducedMotion) eyes.time = 0.5 + 0.3 * Math.min(1, Math.abs(Math.sin(player.look.yaw / 2)));
			player.marker.visible = false;
			player.settle();
			player.setInput(0, 0, false);
			if (value) player.visit(stop);
			if (value && !stop) lock();
			else unlock();
			drag.azimuth = 0;
			drag.elevation = 0;
			hover(null);
		},
		setInput(x: number, up: number, run: boolean, turn = 0) {
			player.setInput(x, up, run, turn);
			// Some browsers only hand over the mouse on a key press or a click.
			if (x || up) resume();
		},
		jump: player.jump,
		zoom(amount: number) {
			zoom = THREE.MathUtils.clamp(zoom * (1 + amount), 0.55, 1.12);
		},
		act,
		setNight(value: boolean) {
			night = value;
		},
		setLanguage(language: SignLanguage) {
			signposts.setLanguage(language);
			floorPanel.setLanguage(language);
		},
		setResting(value: boolean) {
			if (value === resting) return;
			resting = value;
			if (value) unlock();
			else {
				closedAt = performance.now();
				player.putDown();
				resume();
			}
			onVisibility();
		},
		setInsets(value: Insets) {
			insets = value;
		},
		celebrate() {
			spin = 1.6;
			burstLeft = 1.6;
		},
		stats: () => ({ x: player.at.x, y: player.y, z: player.at.z, area: player.area, azimuth: player.look.yaw, calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, pixelRatio }),
		dispose() {
			running = false;
			cancelAnimationFrame(frame);
			observer.disconnect();
			labelObserver.disconnect();
			document.removeEventListener("visibilitychange", onVisibility);
			document.removeEventListener("pointerlockchange", onLock);
			window.removeEventListener("keydown", onEscapeKey, true);
			window.removeEventListener("keyup", onEscapeKey, true);
			unlock();
			canvas.removeEventListener("pointerdown", onDown);
			canvas.removeEventListener("pointermove", onMove);
			canvas.removeEventListener("pointerup", onUp);
			canvas.removeEventListener("pointercancel", onUp);
			canvas.removeEventListener("lostpointercapture", onLost);
			canvas.removeEventListener("pointerleave", onLeave);
			scene.traverse((object) => {
				if (object instanceof THREE.Mesh || object instanceof THREE.Points) {
					object.geometry.dispose();
					(Array.isArray(object.material) ? object.material : [object.material]).forEach((mat: THREE.Material) => mat.dispose());
				}
			});
			composer?.dispose();
			renderer.dispose();
		},
	};
}

export type World = Awaited<ReturnType<typeof createWorld>>;
