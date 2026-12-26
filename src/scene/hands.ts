import * as THREE from "three";
import { Kit, type Materials, type V3 } from "./kit";

type Side = "left" | "right";
/** How far each finger is bent, from the index finger to the little one, and the thumb across the palm. */
type Curl = [number, number, number, number, number];
/** Where the wrist is and how the hand is turned, seen from the camera. */
interface Pose {
	at: THREE.Vector3;
	turn: THREE.Quaternion;
	curl: Curl;
}
/** One movement of the hand. */
interface Step {
	/** Asked again on every frame, so the hand follows whatever it reaches for. */
	pose: () => Pose;
	time: number;
	/** The hand stays at the end of the movement until this is true. */
	until?: () => boolean;
	done?: () => void;
	carry?: "receiver" | "sheet";
	/** Something out of reach the visitor leans towards. */
	lean?: THREE.Vector3;
}

const FLAT: Curl = [0.1, 0.08, 0.1, 0.14, 0];
const LOOSE: Curl = [0.35, 0.45, 0.55, 0.6, 0.2];
const POINT: Curl = [0.04, 1.45, 1.5, 1.5, 0.9];
const GRIP: Curl = [1.05, 1.1, 1.12, 1.15, 0.75];
const PINCH: Curl = [-0.02, -0.02, -0.02, -0.02, 0.62];
/** The tip of the index finger, from the wrist. */
const TIP = new THREE.Vector3(-0.0375, 0, -0.227);

const vec = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Turns the hand so that the fingers point along `fingers` and the palm looks along `palm`. */
function facing(fingers: THREE.Vector3, palm: THREE.Vector3) {
	const f = fingers.clone().normalize();
	const p = palm.clone().addScaledVector(f, -palm.dot(f)).normalize();
	return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(p.clone().cross(f), p.clone().negate(), f.clone().negate()));
}

/** The visitor's own hand, with the things it can pick up. */
export function createHands(m: Materials, phone: { cradle: V3; socket: V3 }) {
	// The arm points along -z with the palm down. It is a right one; mirrored, it becomes the left.
	const arm = new Kit()
		.box(m.gold, [0.13, 0.13, 1.1], [0, 0, 0.64])
		.box(m.paper, [0.136, 0.136, 0.05], [0, 0, 0.1])
		.box(m.skin, [0.08, 0.055, 0.14], [0, 0, 0.03])
		.box(m.skin, [0.104, 0.05, 0.11], [0, 0, -0.05])
		.build(false);
	arm.visible = false;
	const finger = (at: V3, thick: number, near: number, far: number) => {
		const bone = (length: number) => new Kit().put(m.skin, new THREE.CapsuleGeometry(thick, length, 4, 10), [0, 0, -length / 2], [Math.PI / 2, 0, 0]).build(false);
		const [base, end] = [bone(near), bone(far)];
		base.position.set(...at);
		end.position.z = -near;
		base.add(end);
		arm.add(base);
		return { base, end };
	};
	const fingers = [[-0.0375, 0.066, 0.046], [-0.0125, 0.074, 0.05], [0.0125, 0.068, 0.047], [0.0375, 0.054, 0.038]].map(([x, near, far]) => finger([x, 0, -0.1], 0.0125, near, far));
	const thumb = finger([-0.046, -0.006, -0.03], 0.0145, 0.045, 0.036);
	const bend = (curl: Curl) => {
		fingers.forEach(({ base, end }, i) => {
			base.rotation.set(-curl[i], (1.5 - i) * 0.05 * (1 - Math.min(1, curl[i])), 0);
			end.rotation.x = -curl[i] * 1.05;
		});
		thumb.base.rotation.set(-curl[4] * 0.9, 0.75 - curl[4] * 0.85, 0, "YXZ");
		thumb.end.rotation.set(-curl[4] * 0.3, -curl[4] * 0.7, 0);
	};

	// A sheet of paper, upright when the hand holds its lower right corner.
	const sheet = new Kit().box(m.paper, [0.3, 0.42, 0.003], [0, 0, 0]).box(m.rust, [0.13, 0.022, 0.002], [-0.055, 0.165, 0.002]);
	for (let i = 0; i < 11; i++) sheet.box(i % 4 === 0 ? m.rust : m.steel, [i % 4 === 0 ? 0.08 : 0.2 + ((i * 3) % 4) * 0.015, 0.008, 0.002], [i % 4 === 0 ? -0.08 : -0.01, 0.125 - i * 0.026, 0.002]);
	const page = sheet.build(false);
	const [up, left] = [vec(-0.9, 0, -0.44), vec(0.44, 0, -0.9)];
	page.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(left.clone().negate(), up, vec(0, -1, 0)));
	page.position.set(0, -0.027, -0.1).addScaledVector(up, 0.15).addScaledVector(left, 0.09);
	page.visible = false;
	arm.add(page);

	// The receiver of the telephone, upright on its hook, and its cord.
	const receiver = new Kit()
		.box(m.paper, [0.036, 0.24, 0.036], [0, 0, 0])
		.cyl(m.paper, 0.036, 0.03, 0.045, [0, 0.105, -0.026], 18, [-Math.PI / 2, 0, 0])
		.cyl(m.paper, 0.036, 0.03, 0.045, [0, -0.105, -0.026], 18, [-Math.PI / 2, 0, 0])
		.cyl(m.coal, 0.026, 0.026, 0.004, [0, 0.105, -0.049], 18, [Math.PI / 2, 0, 0])
		.cyl(m.coal, 0.026, 0.026, 0.004, [0, -0.105, -0.049], 18, [Math.PI / 2, 0, 0])
		.build(false);
	const cradle = vec(...phone.cradle);
	const socket = vec(...phone.socket);
	receiver.position.copy(cradle);
	const cord = new THREE.InstancedMesh(new THREE.TorusGeometry(0.013, 0.0045, 5, 10), m.coal, 56);
	cord.frustumCulled = false;
	const [bead, along, ONE, FORWARD] = [new THREE.Matrix4(), new THREE.Quaternion(), vec(1, 1, 1), vec(0, 0, 1)];
	const hang = () => {
		const end = vec(0, -0.125, 0).applyQuaternion(receiver.quaternion).add(receiver.position);
		const sag = Math.max(0.05, 0.34 - socket.distanceTo(end) * 0.2);
		const point = (t: number) => socket.clone().lerp(end, t).add(vec(0, -4 * sag * t * (1 - t), 0));
		for (let i = 0; i < cord.count; i++) {
			const t = i / (cord.count - 1);
			const at = point(t);
			along.setFromUnitVectors(FORWARD, point(t + 0.01).sub(at).normalize());
			cord.setMatrixAt(i, bead.compose(at, along, ONE));
		}
		cord.instanceMatrix.needsUpdate = true;
	};
	hang();

	const view = { camera: null as THREE.PerspectiveCamera | null };
	let side: Side = "right";
	let clock = 0;
	/** A place in the world as the visitor sees it. */
	const seen = (x: THREE.Vector3) => (view.camera ? view.camera.worldToLocal(x.clone()) : x.clone());
	const halfWidth = (z: number) => (view.camera ? Math.tan(THREE.MathUtils.degToRad(view.camera.fov / 2)) * view.camera.aspect * Math.abs(z) : 1);
	/** An open panel pushes the picture aside. This is how far, that deep in it. */
	const pushed = (z: number) => {
		const shift = view.camera?.view;
		return shift ? (shift.offsetX / shift.fullWidth) * 2 * halfWidth(z) : 0;
	};
	/** Keeps the hand in the picture on narrow screens. */
	const inside = (x: number, z: number, share = 0.62) => {
		return Math.min(x, halfWidth(z) * share) * (side === "left" ? -1 : 1);
	};
	const shoulder = () => vec(side === "left" ? -0.3 : 0.3, -0.55, 0.12);
	/** Fingers on something in the world, reaching from the shoulder. */
	const touching = (spot: THREE.Vector3, grip: THREE.Vector3, palm: THREE.Vector3, curl: Curl): Pose => {
		const target = seen(spot);
		const turn = facing(target.clone().sub(shoulder()), palm);
		return { at: target.sub(grip.clone().applyQuaternion(turn)), turn, curl };
	};

	const poses = {
		rest: (): Pose => ({ at: vec(inside(0.34, 1), -0.85, -0.3), turn: facing(vec(side === "left" ? 0.15 : -0.15, 0.4, -0.9), vec(0, -1, 0)), curl: LOOSE }),
		stroke: (): Pose => ({ at: vec(0.1, 0.06, -0.98 + Math.sin(clock * 11) * 0.08), turn: new THREE.Quaternion().setFromEuler(new THREE.Euler(0.42, 0.34, 0)), curl: FLAT }),
		wave: (calm: boolean): Pose => {
			const lean = calm ? 0 : Math.sin(clock * 10) * 0.3;
			const fingers = vec(Math.sin(lean) - 0.08, Math.cos(lean), -0.12);
			return { at: vec(inside(0.36, 0.62, 0.86), -0.45, -0.62).addScaledVector(fingers, 0.3), turn: facing(fingers, vec(0, -0.1, -1)), curl: FLAT };
		},
		press: (spot: THREE.Vector3): Pose => touching(spot, TIP, vec(-0.35, -1, 0), POINT),
		/** The left hand around the receiver on its hook. */
		hook: (open: boolean): Pose => touching(cradle, vec(0, -0.045, -0.1), vec(1, 0, 0), open ? FLAT : GRIP),
		listen: (): Pose => ({ at: vec(inside(0.36, 0.55) + pushed(0.55), -0.2, -0.5), turn: facing(vec(0.3, 0.55, -0.6), vec(1, 0, 0.35)), curl: GRIP }),
		take: (spot: THREE.Vector3): Pose => touching(spot, vec(0, -0.01, -0.17), vec(0, -1, 0), PINCH),
		read: (): Pose => ({ at: vec(inside(0.3, 0.62), -0.24, -0.62), turn: facing(vec(-0.9, 0.44, 0), vec(0, 0, 1)), curl: PINCH }),
	};

	let steps: Step[] = [];
	let progress = 0;
	const now: Pose = poses.rest();
	let from: Pose & { lean: THREE.Vector3 } = { ...poses.rest(), lean: vec(0, 0, 0) };
	/** How far the visitor leans over. */
	const lean = vec(0, 0, 0);
	/** 0 is on the hook, 1 is in the hand. */
	let held = 0;
	const begin = () => {
		progress = 0;
		from = { at: now.at.clone(), turn: now.turn.clone(), curl: [...now.curl], lean: lean.clone() };
	};

	return {
		arm,
		receiver,
		cord,
		poses,
		lean,
		get busy() {
			return steps.length > 0;
		},
		play(which: Side, ...next: Step[]) {
			if (which !== side || steps.length === 0) {
				side = which;
				const { at, turn, curl } = poses.rest();
				now.at.copy(at);
				now.turn.copy(turn);
				now.curl = [...curl];
			}
			steps = next;
			begin();
		},
		/** Lets go of everything at once. */
		drop() {
			steps = [];
			lean.set(0, 0, 0);
			held = 0;
			arm.visible = false;
			receiver.position.copy(cradle);
			receiver.quaternion.identity();
			hang();
		},
		update(dt: number, camera: THREE.PerspectiveCamera, feet: { x: number; z: number }) {
			view.camera = camera;
			clock += dt;
			const step = steps[0];
			arm.visible = step !== undefined;
			if (step) {
				progress = Math.min(1, progress + dt / step.time);
				const k = progress * progress * (3 - 2 * progress);
				const to = step.pose();
				now.at.lerpVectors(from.at, to.at, k);
				now.turn.slerpQuaternions(from.turn, to.turn, k);
				now.curl = to.curl.map((bent, i) => from.curl[i] + (bent - from.curl[i]) * k) as Curl;
				const reach = step.lean ? vec(step.lean.x - feet.x, 0, step.lean.z - feet.z) : vec(0, 0, 0);
				reach.setLength(THREE.MathUtils.clamp(reach.length() - 0.72, 0, 1.2));
				lean.lerpVectors(from.lean, reach, k);
				arm.position.copy(now.at);
				arm.quaternion.copy(now.turn);
				arm.scale.x = side === "left" ? -1 : 1;
				bend(now.curl);
				page.visible = step.carry === "sheet";
				if (progress === 1 && (step.until?.() ?? true)) {
					begin();
					steps.shift();
					step.done?.();
				}
			} else lean.multiplyScalar(Math.exp(-dt * 10));

			const goal = step?.carry === "receiver" ? 1 : 0;
			if (held === goal && goal === 0) return;
			held = THREE.MathUtils.clamp(held + (goal ? dt : -dt) / 0.22, 0, 1);
			const turn = camera.getWorldQuaternion(new THREE.Quaternion()).multiply(now.turn);
			const inHand = vec(0, -0.045, -0.1).applyQuaternion(now.turn).add(now.at).applyMatrix4(camera.matrixWorld);
			// In the hand, its ends turn from the telephone towards the visitor.
			turn.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -Math.PI / 2))).multiply(new THREE.Quaternion().setFromAxisAngle(vec(0, 1, 0), -2.2 * held));
			receiver.position.lerpVectors(cradle, inHand, held);
			receiver.quaternion.identity().slerp(turn, held);
			hang();
		},
	};
}
