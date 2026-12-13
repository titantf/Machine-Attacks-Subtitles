// Puts every robot model in the weapon and stand pose TF2 gives it.
//   node scripts/robots/fix-robots.mjs site/models <out dir> scripts/robots/stances scripts/robots/loadouts.json [--write] [--only robots/a.glb,b.glb] [--items <dir>]
// Needs @gltf-transform/core, extensions, functions and meshoptimizer (see README.md).
// Reads every robots/*.glb and every other model loadouts.json lists. A model
// that does not hold its robot's weapon gets it from another robot of the same
// class that holds it (same skeleton). Every model that changes is then set to
// its class's stand pose for that slot (frame 0 of TF2's stand_<SLOT>).
// Prints a JSON report; --write saves the changed models under <out dir>.
import fs from "node:fs";
import path from "node:path";
import { NodeIO, PropertyType } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { copyToDocument, prune } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";

const args = process.argv.slice(2);
const flag = (n) => args.includes(n);
const opt = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };
const [inDir, outDir, stDir, expPath] = args.filter((a, i) => !a.startsWith("--") && !["--only", "--items"].includes(args[i - 1]));
const only = opt("--only")?.split(",");
const WRITE = flag("--write");
// TF2 item models (tools/tf-assets output, named <model>.glb) for weapons no robot holds.
const itemDir = opt("--items");
// Test only: use the item model even when a robot holds the weapon, to compare the two.
const PREFER_ITEMS = flag("--prefer-items");

await MeshoptDecoder.ready;
await MeshoptEncoder.ready;
const io = new NodeIO()
	.registerExtensions(ALL_EXTENSIONS)
	.registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });

const norm = (s) => String(s ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
const expected = JSON.parse(fs.readFileSync(expPath, "utf8"));
const stances = {};
for (const f of fs.readdirSync(stDir)) stances[f.replace(".json", "")] = JSON.parse(fs.readFileSync(path.join(stDir, f), "utf8"));

const ARM = /^bip_(upperArm|lowerArm|hand|collar|clavicle)_[LR]$/i;
// A held weapon is a part drawn with a weapon material (models/weapons/...), or
// skinned to a weapon bone, or only to the hands (fists, gloves, claws). Weapons
// worn on the body (a shield, a banner, a backpack) are not held.
const WEAPON_MATERIAL = /(^|[\/\\])weapons[\/\\]/i;
const WORN = /targe|persian_shield|buffpack|battalion|warpack|backpack/i;
const isHeldSkin = (joints) =>
	joints.some((n) => /^(vm_)?weapon_bone/.test(n)) ||
	(joints.some((n) => /^bip_hand_[LR]/.test(n)) && joints.every((n) => /^(bip_hand_[LR]|bip_finger|stage_origin)/.test(n)));
const CLASS = [[/^bot_scout/, "scout"], [/^bot_soldier/, "soldier"], [/^bot_pyro/, "pyro"], [/^bot_demo/, "demoman"], [/^bot_heavy/, "heavy"], [/^bot_engineer/, "engineer"], [/^bot_medic/, "medic"], [/^bot_sniper/, "sniper"], [/^bot_spy/, "spy"]];

function angle(a, b) {
	const d = Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]) / (Math.hypot(...a) * Math.hypot(...b));
	return (2 * Math.acos(Math.min(1, d)) * 180) / Math.PI;
}

/** What a robot document holds and how it stands. */
function read(doc) {
	const root = doc.getRoot();
	const armNode = root.listNodes().find((n) => n.getName().endsWith("_ARM"));
	const arm = armNode?.getName() ?? "";
	const cls = CLASS.find(([re]) => re.test(arm))?.[1] ?? null;
	const body = root.listSkins().reduce((a, s) => (!a || s.listJoints().length > a.listJoints().length ? s : a), null);
	const bodyJoints = new Set(body?.listJoints() ?? []);
	const held = root.listNodes().filter((n) => {
		const s = n.getSkin();
		if (!n.getMesh() || !s) return false;
		const mats = n.getMesh().listPrimitives().map((p) => p.getMaterial()?.getName() ?? "");
		if (WORN.test(n.getName()) || mats.some((m) => WORN.test(m))) return false;
		if (mats.some((m) => WEAPON_MATERIAL.test(m))) return true;
		const j = s.listJoints();
		return s !== body && j.length <= 24 && isHeldSkin(j.map((x) => x.getName()));
	});
	const anim = root.listAnimations()[0];
	const chan = new Map();
	for (const ch of anim?.listChannels() ?? []) chan.set(`${ch.getTargetNode().getName()}|${ch.getTargetPath()}|${bodyJoints.has(ch.getTargetNode()) ? "b" : "x"}`, ch);
	const rotOf = (node) => {
		const ch = anim?.listChannels().find((c) => c.getTargetNode() === node && c.getTargetPath() === "rotation");
		return ch ? ch.getSampler().getOutput().getElement(0, []) : node.getRotation();
	};
	return { root, arm, cls, body, bodyJoints, held, anim, rotOf };
}

/** Mean arm-bone angle (degrees) between the robot's idle and a stand pose. */
function poseError(r, slot) {
	const st = stances[r.cls]?.[slot];
	if (!st) return null;
	let sum = 0, n = 0;
	for (const j of r.bodyJoints) {
		if (!ARM.test(j.getName()) || !st[j.getName()]) continue;
		sum += angle(r.rotOf(j), st[j.getName()].slice(0, 4));
		n++;
	}
	return n ? sum / n : null;
}

// A weapon's parts are named after its model, less the class suffix some
// models carry (c_fireaxe_pyro is drawn from c_fireaxe_reference).
const keys = (held) => [norm(held), norm(held.replace(/_(scout|soldier|pyro|demo|heavy|engineer|medic|sniper|spy)$/, ""))];
const isHeld = (name, held) => keys(held).some((k) => norm(name).includes(k));
const holds = (r, held) => r.held.some((n) => isHeld(n.getName(), held));
/** The variant this robot shows: one whose weapon it already holds, else the most common. */
// A model shared by several robots shows the most common loadout. A model for one
// robot (a boss with phases, and its clones) keeps whichever of its real loadouts
// it was baked with.
const robotsOf = (ex) => new Set(ex.robots.map((n) => n.replace(/\s+clone$/i, ""))).size;
function pick(r, ex) {
	if (robotsOf(ex) > 1) return ex.variants[0];
	const has = ex.variants.filter((v) => (v.held ? holds(r, v.held) : r.held.length === 0));
	return has[0] ?? ex.variants[0];
}

function constChannel(doc, anim, node, pathName, value) {
	const existing = anim.listChannels().find((c) => c.getTargetNode() === node && c.getTargetPath() === pathName);
	// Boss bakes give each channel its own keyframe times, so the new values
	// must match the count of the times their sampler already uses.
	const input = existing ? existing.getSampler().getInput() : anim.listSamplers()[0].getInput();
	const n = input.getCount();
	const arr = new Float32Array(n * value.length);
	for (let i = 0; i < n; i++) arr.set(value, i * value.length);
	const buf = doc.getRoot().listBuffers()[0];
	const out = doc.createAccessor().setType(value.length === 4 ? "VEC4" : "VEC3").setArray(arr).setBuffer(buf);
	if (existing) {
		existing.getSampler().setOutput(out).setInterpolation("LINEAR");
	} else {
		const s = doc.createAnimationSampler().setInput(input).setOutput(out).setInterpolation("LINEAR");
		anim.addSampler(s).addChannel(doc.createAnimationChannel().setTargetNode(node).setTargetPath(pathName).setSampler(s));
	}
	if (pathName === "rotation") node.setRotation(value);
	else node.setTranslation(value);
}

/**
 * Moves the held weapon meshes of donor D into T, on T's skeleton. The donor is
 * another robot, or (item set) a TF2 item model as tools/tf-assets converts it:
 * its bones are in inches under a root that TF2 bonemerges onto the class
 * bone of the same name, so they are scaled to T's unit (item.S).
 */
function transplant(T, t, D, d, held, item) {
	for (const n of t.held) n.dispose();
	const tByName = new Map();
	for (const j of t.bodyJoints) tByName.set(j.getName(), j);
	const made = new Map(); // donor node -> target node
	const mapNode = (dn) => {
		if (made.has(dn)) return made.get(dn);
		if ((item || d.bodyJoints.has(dn)) && tByName.has(dn.getName())) {
			made.set(dn, tByName.get(dn.getName()));
			return made.get(dn);
		}
		const p = dn.getParentNode();
		if (item && !p) throw new Error(`${dn.getName()} has no bone of that name on the robot to follow`);
		const tr = item ? dn.getTranslation().map((v) => v * item.S) : dn.getTranslation();
		const nn = T.createNode(dn.getName()).setTranslation(tr).setRotation(dn.getRotation()).setScale(dn.getScale());
		made.set(dn, nn);
		if (p) mapNode(p).addChild(nn);
		else T.getRoot().listScenes()[0].addChild(nn);
		// Its own pose from the donor's idle.
		for (const ch of d.anim?.listChannels() ?? []) {
			if (ch.getTargetNode() !== dn || ch.getTargetPath() === "scale") continue;
			constChannel(T, t.anim, nn, ch.getTargetPath(), ch.getSampler().getOutput().getElement(0, []));
		}
		return nn;
	};
	// Every part of the donor's weapon (a bow comes with its arrow).
	const want = d.held;
	const buf = T.getRoot().listBuffers()[0];
	for (const dn of want) {
		const map = copyToDocument(T, D, [dn.getMesh(), dn.getSkin().getInverseBindMatrices()]);
		const mesh = map.get(dn.getMesh());
		const ibm = map.get(dn.getSkin().getInverseBindMatrices());
		if (item) {
			// Joint space in inches to T's unit: scale the first three rows.
			const a = ibm.getArray().slice();
			for (let i = 0; i < a.length; i++) if (i % 4 < 3) a[i] *= item.S;
			ibm.setArray(a);
		}
		const skin = T.createSkin(dn.getSkin().getName()).setInverseBindMatrices(ibm);
		for (const j of dn.getSkin().listJoints()) skin.addJoint(mapNode(j));
		const sk = dn.getSkin().getSkeleton();
		if (sk) skin.setSkeleton(mapNode(sk));
		const node = T.createNode(dn.getName()).setMesh(mesh).setSkin(skin)
			.setTranslation(dn.getTranslation()).setRotation(dn.getRotation()).setScale(dn.getScale());
		const p = dn.getParentNode();
		if (p) mapNode(p).addChild(node);
		else T.getRoot().listScenes()[0].addChild(node);
	}
	for (const a of T.getRoot().listAccessors()) if (a.getBuffer() !== buf) a.setBuffer(buf);
	for (const b of T.getRoot().listBuffers()) if (b !== buf) b.dispose();
	return want.length;
}

/** The bake's length unit against the game's (inches). */
function unitOf(t, slot) {
	const st = stances[t.cls][slot];
	const ratios = [];
	for (const j of t.bodyJoints) {
		const k = st[j.getName()];
		if (!k || k.length < 7) continue;
		const sl = Math.hypot(k[4], k[5], k[6]);
		if (sl > 1) ratios.push(Math.hypot(...j.getTranslation()) / sl);
	}
	ratios.sort((a, b) => a - b);
	return ratios[ratios.length >> 1] ?? 0.01905;
}

/** Sets the class bones to the class's stand pose for this slot. */
function repose(T, t, slot) {
	const st = stances[t.cls][slot];
	const S = unitOf(t, slot);
	let n = 0;
	for (const j of t.bodyJoints) {
		const k = st[j.getName()];
		if (!k) continue;
		constChannel(T, t.anim, j, "rotation", k.slice(0, 4));
		if (k.length >= 7 && (k[4] || k[5] || k[6])) constChannel(T, t.anim, j, "translation", k.slice(4, 7).map((v) => v * S));
		n++;
	}
	return { n, S };
}

// Index every robot (class, skeleton, held meshes, pose) for donors.
const files = [
	...fs.readdirSync(path.join(inDir, "robots")).filter((f) => f.endsWith(".glb")).map((f) => `robots/${f}`),
	...Object.keys(expected).filter((f) => !f.startsWith("robots/") && fs.existsSync(path.join(inDir, f))),
].sort();
const docs = new Map();
const load = async (f) => {
	if (!docs.has(f)) docs.set(f, await io.read(path.join(inDir, f)));
	return docs.get(f);
};
const index = [];
for (const f of files) {
	const doc = await load(f);
	const r = read(doc);
	index.push({ f, arm: r.arm, cls: r.cls, held: r.held.map((n) => n.getName()), r });
}

const report = [];
if (WRITE) fs.mkdirSync(outDir, { recursive: true });
for (const { f, cls, arm, r } of index) {
	if (only && !only.includes(f)) continue;
	const ex = expected[f];
	const e = ex && cls ? pick(r, ex) : ex;
	if (!e || !cls) { report.push({ f, skip: e ? "no class (draws no items)" : "no popfile robot" }); continue; }
	const row = { f, cls, slot: e.slot, held: e.held, poseBefore: +(poseError(r, e.slot) ?? -1).toFixed(1), heldBefore: r.held.map((n) => n.getName()) };
	const needWeapon = e.held && !holds(r, e.held);
	// A weapon can be several parts (a bow and its arrow, a Caber and its top):
	// when its main part is there, the rest belongs to it.
	const wrongExtra = !e.held && r.held.length > 0;
	const needPose = row.poseBefore < 0 || row.poseBefore > 3;
	if (!needWeapon && !wrongExtra && !needPose) { row.ok = true; report.push(row); continue; }
	const T = await io.read(path.join(inDir, f)); // fresh copy to edit
	let t = read(T);
	if (needWeapon || wrongExtra) {
		if (e.held) {
			const donors = index.filter((x) => x.f !== f && x.cls === cls && x.held.some((h) => isHeld(h, e.held)));
			donors.sort((a, b) => (b.arm === arm) - (a.arm === arm) || (poseError(a.r, e.slot) ?? 99) - (poseError(b.r, e.slot) ?? 99));
			const donor = PREFER_ITEMS ? undefined : donors[0];
			const itemPath = itemDir ? path.join(itemDir, `${e.held}.glb`) : "";
			const I = !donor && itemPath && fs.existsSync(itemPath) ? await io.read(itemPath) : null;
			const parts = I?.getRoot().listNodes().filter((n) => n.getMesh() && n.getSkin()) ?? [];
			// TF2 bonemerges an item's root bones onto the class bones of the same name.
			const rootOf = (n) => (n.getParentNode() ? rootOf(n.getParentNode()) : n);
			const bodyNames = new Set([...t.bodyJoints].map((j) => j.getName()));
			const unplaced = [...new Set(parts.flatMap((n) => n.getSkin().listJoints().map(rootOf)))].filter((n) => !bodyNames.has(n.getName()));
			if (donor) {
				row.donor = donor.f;
				row.moved = transplant(T, t, docs.get(donor.f), donor.r, e.held);
			} else if (parts.length && !unplaced.length) {
				// No robot holds it: take TF2's own item model.
				row.item = `${e.held}.glb`;
				row.moved = transplant(T, t, I, { bodyJoints: new Set(), held: parts, anim: null }, e.held, { S: unitOf(t, e.slot) });
			} else {
				// Nothing to take it from: drop the wrong weapon, keep the pose right.
				row.missing = `no robot of class ${cls} holds ${e.held}` + (unplaced.length ? `; item bones ${unplaced.map((n) => n.getName())} have no robot bone to follow` : "");
				for (const n of t.held) n.dispose();
			}
		} else {
			for (const n of t.held) n.dispose();
		}
		t = read(T);
	}
	if (!stances[cls]?.[e.slot]) { row.error = `${cls} has no ${e.slot} stand pose`; report.push(row); continue; }
	row.repose = repose(T, t, e.slot);
	await prune(T, { propertyTypes: [PropertyType.MESH, PropertyType.SKIN, PropertyType.MATERIAL, PropertyType.TEXTURE, PropertyType.ACCESSOR, PropertyType.PRIMITIVE] });
	t = read(T);
	row.poseAfter = +(poseError(t, e.slot) ?? -1).toFixed(1);
	row.heldAfter = t.held.map((n) => n.getName());
	if (WRITE) {
		fs.mkdirSync(path.dirname(path.join(outDir, f)), { recursive: true });
		await io.write(path.join(outDir, f), T);
	}
	report.push(row);
}
console.log(JSON.stringify(report, null, 1));
