// The Reaper stage: the game's own robot model, in its BLU paint, wearing the
// Reaper's hats and holding its weapon, on a turntable. It plays the robot's
// combat stand with a slow scan on top that gives way to watching the cursor,
// turns by drag, spins on click, and draws only while on screen. With sound on
// (sound.js), the robot says one of its lines when picked or clicked.
// A port of the robot stage on the AOT page, without a build step.

export { say, soundSwitch } from "./sound.js";

const REST_YAW = 0.5;
const BANDS = 24;
const FILL = 0.97;

let kit = null;
function loadKit() {
	kit ??= Promise.all([
		import("./vendor/three.module.min.js"),
		import("./vendor/GLTFLoader.js"),
		import("./vendor/meshopt_decoder.module.js"),
		import("./vendor/RoomEnvironment.js"),
	]).then(([THREE, loader, meshopt, room]) => ({
		THREE,
		GLTFLoader: loader.GLTFLoader,
		MeshoptDecoder: meshopt.MeshoptDecoder,
		RoomEnvironment: room.RoomEnvironment,
	}));
	kit.catch(() => { kit = null; });
	return kit;
}

export function hasWebGL() {
	try {
		const probe = document.createElement("canvas");
		// A device without a graphics chip draws every frame on its processor, and the page
		// stands still for seconds. It keeps the pictures instead.
		const only = { failIfMajorPerformanceCaveat: true };
		const context = probe.getContext("webgl2", only) ?? probe.getContext("webgl", only);
		if (!context) return false;
		// Some browsers draw that way without saying so; the renderer's name still tells.
		const info = context.getExtension("WEBGL_debug_renderer_info");
		const name = String(context.getParameter(info?.UNMASKED_RENDERER_WEBGL ?? context.RENDERER));
		context.getExtension("WEBGL_lose_context")?.loseContext();
		return !/swiftshader|llvmpipe|softpipe|software|basic render/i.test(name);
	} catch {
		return false;
	}
}

export function lowPowerDevice() {
	const nav = navigator;
	if (nav.connection?.saveData) return true;
	if (typeof nav.deviceMemory === "number" && nav.deviceMemory < 2) return true;
	return nav.hardwareConcurrency > 0 && nav.hardwareConcurrency <= 2;
}

function materialsOf(mesh) {
	return Array.isArray(mesh.material) ? mesh.material : [mesh.material];
}

function freeMeshes(THREE, root) {
	root.traverse((child) => {
		if (!child.isMesh) return;
		child.geometry.dispose();
		for (const material of materialsOf(child)) {
			for (const value of Object.values(material)) {
				if (value instanceof THREE.Texture) value.dispose();
			}
			material.dispose();
		}
	});
}

// Where the cursor is, for the robot to look at. Touch looks at a finger
// while it is down and lets go when it lifts.
const pointer = { x: 0, y: 0, on: false, leftAt: -Infinity, listening: false };
function leave() {
	if (pointer.on) {
		pointer.on = false;
		pointer.leftAt = performance.now();
	}
}
function listen() {
	if (pointer.listening) return;
	pointer.listening = true;
	const follow = (e) => { pointer.x = e.clientX; pointer.y = e.clientY; pointer.on = true; };
	const lift = (e) => { if (e.pointerType === "touch") leave(); };
	addEventListener("pointermove", follow, { passive: true });
	addEventListener("pointerdown", follow, { passive: true });
	addEventListener("pointerup", lift, { passive: true });
	addEventListener("pointercancel", lift, { passive: true });
	document.documentElement.addEventListener("pointerleave", leave);
	addEventListener("blur", leave);
}
const clamp = (v, l) => Math.max(-l, Math.min(l, v));
function gazeAt(canvas, eyeLine) {
	listen();
	const gone = (performance.now() - pointer.leftAt) / 1000;
	const weight = pointer.on ? 1 : Math.max(0, 1 - gone / 1.5);
	if (weight === 0) return { pitch: 0, weight, yaw: 0 };
	const box = canvas.getBoundingClientRect();
	const depth = Math.max(320, innerWidth * 0.32);
	const dx = pointer.x - (box.left + box.width / 2);
	const dy = pointer.y - (box.top + box.height * eyeLine);
	return {
		pitch: Math.max(-0.2, Math.min(0.12, Math.atan2(dy, depth))),
		weight,
		yaw: clamp(Math.atan2(dx, depth), 1.15),
	};
}
const ease = (from, to, delta, rate = 6) => from + (to - from) * (1 - Math.exp(-rate * delta));

// The scan: the torso turns as one block, the head looks a little further.
const SCAN_BONES = [["bip_spine_1", 0.3, false], ["bip_spine_2", 0.3, false], ["bip_spine_3", 0.4, false], ["bip_head", 1, true]];
const dwell = (w) => Math.tanh(2.4 * w) / Math.tanh(2.4);
function createScan(THREE, model, phase) {
	const up = new THREE.Vector3(0, 1, 0);
	const side = new THREE.Vector3(1, 0, 0);
	model.updateMatrixWorld(true);
	const modelTurn = model.getWorldQuaternion(new THREE.Quaternion());
	const inParent = (bone, dir) => {
		const parent = bone.parent?.getWorldQuaternion(new THREE.Quaternion()) ?? new THREE.Quaternion();
		return dir.clone().applyQuaternion(parent.invert().multiply(modelTurn)).normalize();
	};
	const parts = [];
	for (const [name, share, head] of SCAN_BONES) {
		const bone = model.getObjectByName(name);
		if (bone?.parent) {
			parts.push({ axis: inParent(bone, up), nod: inParent(bone, side), base: bone.quaternion.clone(), out: bone.quaternion.clone(), bone, head, share });
		}
	}
	if (!parts.length) return null;
	const turn = new THREE.Quaternion();
	const nod = new THREE.Quaternion();
	return {
		update(elapsed, look) {
			const now = elapsed * 0.57 + phase;
			const lead = look.weight;
			const sweep = (dwell(Math.sin(now)) * 0.86 + Math.sin(now * 2.7) * 0.14) * 0.27;
			const glance = dwell(Math.sin(now + 0.7)) * 0.3;
			const body = sweep * (1 - lead) + look.yaw * 0.45 * lead;
			const head = glance * (1 - lead) + look.yaw * 0.55 * lead;
			const tip = look.pitch * lead;
			for (const part of parts) {
				if (!part.bone.quaternion.equals(part.out)) part.base.copy(part.bone.quaternion);
				part.out.copy(part.base);
				if (part.head && tip !== 0) {
					nod.setFromAxisAngle(part.nod, tip);
					part.out.premultiply(nod);
				}
				turn.setFromAxisAngle(part.axis, part.share * (part.head ? head : body));
				part.out.premultiply(turn);
				part.bone.quaternion.copy(part.out);
			}
		},
	};
}

// Drag to turn (it coasts on when let go), click to spin once round.
function createTurn(canvas, reduced) {
	let yaw = REST_YAW, velocity = 0, spinLeft = 0, dragging = false, lastX = 0, moved = 0;
	canvas.addEventListener("pointerdown", (e) => {
		dragging = true; moved = 0; lastX = e.clientX; velocity = 0; spinLeft = 0;
		canvas.setPointerCapture(e.pointerId);
	});
	canvas.addEventListener("pointermove", (e) => {
		if (!dragging) return;
		const dx = e.clientX - lastX;
		lastX = e.clientX;
		moved += Math.abs(dx);
		velocity = dx * 0.012;
		yaw += velocity;
	});
	const up = () => { dragging = false; };
	canvas.addEventListener("pointerup", up);
	canvas.addEventListener("pointercancel", up);
	return {
		// Answers whether it was a click rather than the end of a drag.
		spin() {
			if (moved >= 4) return false;
			if (!reduced) spinLeft = Math.PI * 2;
			return true;
		},
		reset() { yaw = REST_YAW; velocity = 0; spinLeft = 0; },
		step(delta) {
			if (!dragging) {
				if (spinLeft > 0) {
					const s = Math.min(spinLeft, delta * 9 * Math.max(0.25, spinLeft / Math.PI));
					yaw += s;
					spinLeft -= s;
				} else {
					yaw += velocity;
					velocity *= 0.92;
				}
			}
			return yaw;
		},
	};
}

// Picking a robot must answer the tap first, so the work of standing it up
// waits for the page to paint once, then runs in slices short enough for the
// next tap to get in between. The timer covers a tab that is not painting.
const painted = () => new Promise((resolve) => {
	const late = setTimeout(resolve, 120);
	requestAnimationFrame(() => setTimeout(() => { clearTimeout(late); resolve(); }));
});
const breathe = () => (globalThis.scheduler?.yield ? scheduler.yield() : new Promise((resolve) => setTimeout(resolve)));
const SLICE = 8;
const BATCH = 256;

/** Measures the model as it stands: its box, the box of each skinned mesh in
 * its own space, and how far it reaches around its middle at every height.
 * Answers null when wanted() turns false on the way. */
async function measure(THREE, model, wanted) {
	model.updateMatrixWorld(true);
	const meshes = [];
	model.traverse((c) => { if (c.isMesh) meshes.push(c); });
	const box = new THREE.Box3();
	const skins = [];
	const points = [];
	const at = new THREE.Vector3();
	let until = performance.now() + SLICE;
	for (const mesh of meshes) {
		const count = mesh.geometry.getAttribute("position").count;
		const own = new THREE.Box3();
		const placed = new Float64Array(count * 3);
		for (let i = 0; i < count; i++) {
			if (i % BATCH === 0 && performance.now() > until) {
				await breathe();
				if (!wanted()) return null;
				until = performance.now() + SLICE;
			}
			own.expandByPoint(mesh.getVertexPosition(i, at));
			at.applyMatrix4(mesh.matrixWorld).toArray(placed, i * 3);
		}
		if (mesh.isSkinnedMesh) skins.push(own);
		points.push(placed);
		box.union(own.clone().applyMatrix4(mesh.matrixWorld));
	}
	const center = box.getCenter(new THREE.Vector3());
	const tall = Math.max(box.max.y - box.min.y, 1e-6);
	const sweep = new Array(BANDS).fill(0);
	for (const placed of points) {
		for (let i = 0; i < placed.length; i += 3) {
			const band = Math.min(BANDS - 1, Math.max(0, Math.floor(((placed[i + 1] - box.min.y) / tall) * BANDS)));
			sweep[band] = Math.max(sweep[band], Math.hypot(placed[i] - center.x, placed[i + 2] - center.z));
		}
	}
	return { center, floor: box.min.y, height: box.max.y - box.min.y, skins, sweep };
}
function fitView(tall, sweep, half, halfWide) {
	const slope = Math.tan(half);
	const step = tall / sweep.length;
	const eyeAt = (d) => {
		let eye = Math.max(tall * 0.55, d * slope * 0.8 + tall * 0.05);
		sweep.forEach((far, band) => { if (far > 0) eye = Math.min(eye, band * step + slope * (d - far)); });
		return eye;
	};
	const fits = (d) => {
		const eye = eyeAt(d);
		return sweep.every((far, band) => far <= 0 || (band + 1) * step - eye <= slope * (d - far));
	};
	let near = (tall * 0.62) / slope;
	for (const far of sweep) near = Math.max(near, far / (Math.sin(halfWide) * FILL));
	if (!fits(near)) {
		let far = near * 8;
		for (let pass = 0; pass < 24; pass++) {
			const mid = (near + far) / 2;
			if (fits(mid)) far = mid; else near = mid;
		}
		near = far;
	}
	return { distance: near, eye: eyeAt(near) };
}

/** A stage on the canvas. load(url) swaps the robot; answers a promise that
 * settles when the new one stands on the plinth. */
export async function createStage(canvas, { reducedMotion }) {
	const { THREE, GLTFLoader, MeshoptDecoder, RoomEnvironment } = await loadKit();
	const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, canvas, powerPreference: "low-power", preserveDrawingBuffer: false });
	renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
	renderer.outputColorSpace = THREE.SRGBColorSpace;
	renderer.toneMapping = THREE.NeutralToneMapping;
	renderer.toneMappingExposure = 1.3;
	const scene = new THREE.Scene();
	const pmrem = new THREE.PMREMGenerator(renderer);
	scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
	pmrem.dispose();
	scene.environmentIntensity = 0.55;
	// Painted steel: a neutral studio light, a cool fill, a white rim, and a
	// red kicker from below for the Reapers' plinth.
	scene.add(new THREE.HemisphereLight(0xf2f5ff, 0x2e333a, 1.4));
	const light = (color, intensity, [x, y, z]) => {
		const l = new THREE.DirectionalLight(color, intensity);
		l.position.set(x, y, z);
		scene.add(l);
	};
	light(0xfff6ea, 2.6, [-2.2, 3, 4]);
	light(0xc8dcff, 1.1, [3, 1.2, 3]);
	light(0xffffff, 3, [2.5, 2.8, -3.2]);
	light(0xff5a4a, 1.2, [-3, -0.6, -2]);

	const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 400);
	const turntable = new THREE.Group();
	scene.add(turntable);
	const loader = new GLTFLoader();
	loader.setMeshoptDecoder(MeshoptDecoder);
	const turn = createTurn(canvas, reducedMotion);

	let current = null; // { model, mixer, scan, framed, eyeLine }
	let ticket = 0;
	const cache = new Map();
	const sizes = new Map(); // what measure() found, by model address

	function frame() {
		if (!current) return;
		const { height: tall, sweep } = current.framed;
		const half = (camera.fov * Math.PI) / 360;
		const halfWide = Math.atan(Math.tan(half) * camera.aspect);
		const { distance, eye } = fitView(tall, sweep, half, halfWide);
		camera.position.set(0, eye, distance);
		camera.lookAt(0, eye - tall * 0.05, 0);
		const head = current.model.getObjectByName("bip_head");
		if (head) {
			camera.updateMatrixWorld();
			const at = head.getWorldPosition(new THREE.Vector3()).project(camera);
			current.eyeLine = Math.min(0.9, Math.max(0.05, (1 - at.y) / 2));
		}
	}
	function resize() {
		const { clientWidth: w, clientHeight: h } = canvas;
		if (!(w && h)) return;
		renderer.setSize(w, h, false);
		camera.aspect = w / h;
		camera.updateProjectionMatrix();
		frame();
	}
	const sizer = new ResizeObserver(resize);
	sizer.observe(canvas);
	let visible = true;
	const seen = new IntersectionObserver((entries) => { visible = Boolean(entries.at(-1)?.isIntersecting); });
	seen.observe(canvas);

	const fetchModel = (url) => {
		if (!cache.has(url)) {
			const p = new Promise((resolve, reject) => loader.load(url, resolve, undefined, reject));
			p.catch(() => cache.delete(url));
			cache.set(url, p);
		}
		return cache.get(url);
	};

	async function load(url) {
		const mine = ++ticket;
		const wanted = () => mine === ticket;
		const gltf = await fetchModel(url);
		if (!wanted()) return false;
		// A fresh copy of the scene each time, so a cached model can stand
		// again after it was taken down.
		const { clone } = await import("./vendor/SkeletonUtils.js");
		await painted();
		if (!wanted()) return false;
		const model = clone(gltf.scene);
		model.traverse((child) => {
			if (!child.isMesh) return;
			child.frustumCulled = false;
			child.material = materialsOf(child).length > 1 ? child.material.map((m) => m.clone()) : child.material.clone();
			for (const m of materialsOf(child)) {
				if (m.isMeshStandardMaterial) { m.metalness = 0.25; m.roughness = 0.55; }
			}
		});
		// The new robot is posed and measured off the turntable, so the one on
		// it stays until the swap below.
		const clip = gltf.animations.find((a) => a.name === "idle") ?? gltf.animations[0];
		let mixer = null, scan = null, action = null;
		if (clip) {
			mixer = new THREE.AnimationMixer(model);
			action = mixer.clipAction(clip).play();
			mixer.setTime(0);
			scan = createScan(THREE, model, Math.random() * Math.PI * 2);
		}
		// Every copy of a model stands in the same pose, so it is measured once.
		const size = sizes.get(url) ?? await measure(THREE, model, wanted);
		if (!size || !wanted()) return false;
		sizes.set(url, size);
		// three would work these out again, vertex by vertex, in the first draw.
		let skin = 0;
		model.traverse((child) => {
			if (!child.isSkinnedMesh) return;
			child.boundingBox = size.skins[skin++].clone();
			child.boundingSphere = child.boundingBox.getBoundingSphere(new THREE.Sphere());
		});
		if (mixer && action && clip) {
			// The MA robots hold the first frame of their stand: later frames of
			// the converted clips fold the body over. The scan and the gaze
			// give them life instead.
			action.time = 0;
			action.paused = true;
			mixer.update(0);
		}
		model.position.sub(new THREE.Vector3(size.center.x, size.floor, size.center.z));
		if (current) {
			turntable.remove(current.model);
			current.mixer?.stopAllAction();
		}
		turntable.rotation.y = 0;
		turntable.add(model);
		turntable.updateMatrixWorld(true);
		current = { model, mixer, scan, framed: { height: size.height, sweep: size.sweep }, eyeLine: 0.25 };
		turn.reset();
		resize();
		return true;
	}

	const clock = new THREE.Clock();
	const look = { pitch: 0, weight: 0, yaw: 0 };
	renderer.setAnimationLoop(() => {
		const delta = Math.min(clock.getDelta(), 0.1);
		if (!visible || document.hidden || !current) return;
		if (!reducedMotion) {
			const g = gazeAt(canvas, current.eyeLine);
			look.weight = ease(look.weight, g.weight, delta, 3);
			look.yaw = ease(look.yaw, g.yaw, delta, 5);
			look.pitch = ease(look.pitch, g.pitch, delta, 5);
		}
		turntable.rotation.y = turn.step(delta) + look.yaw * 0.5 * look.weight;
		if (current.mixer && !reducedMotion) {
			current.mixer.update(delta);
			current.scan?.update(clock.elapsedTime, { pitch: look.pitch, weight: look.weight, yaw: look.yaw * 0.5 });
		}
		renderer.render(scene, camera);
	});

	// Hands the WebGL context back, for pages with more robots than a browser
	// lets draw at once (the wiki keeps a few stages up and puts the rest away).
	function dispose() {
		ticket++;
		renderer.setAnimationLoop(null);
		sizer.disconnect();
		seen.disconnect();
		freeMeshes(THREE, scene);
		scene.environment?.dispose();
		renderer.dispose();
		renderer.forceContextLoss();
	}

	return { load, spin: turn.spin, prefetch: (url) => fetchModel(url).catch(() => {}), free: () => freeMeshes(THREE, scene), dispose };
}
