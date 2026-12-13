// Fails the build when a robot model holds the wrong weapon or stands in the
// wrong pose. Runs before every deploy (.github/workflows/pages.yml).
//
//   node scripts/robots/check-robots.mjs [site/models]
//
// The truth is TF2's, read from the mission popfiles:
//   loadouts.json    per model: the robots drawn with it and what each one
//                    holds (the weapon model and its slot), most spawns first.
//                    Made from the popfiles by Renown's loadout reader, the same
//                    rules Renown's own robot previews are tested against.
//   stances/*.json   per class and slot, the stand pose TF2 plays while that
//                    slot is out (frame 0 of stand_<SLOT>), bone by bone.
//   exceptions.json  models the check cannot hold to that, each with a reason.
//
// A model drawn for several robots must show the most common loadout. A model
// for one robot (a boss with phases, and its clones) may show any of its real loadouts.
// fix-robots.mjs repairs models that fail. No dependencies beyond Node.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, "../..");
const dir = path.resolve(process.argv[2] ?? path.join(repo, "site/models"));
const { MeshoptDecoder } = await import(path.join(repo, "site/vendor/meshopt_decoder.module.js"));
await MeshoptDecoder.ready;

const loadouts = JSON.parse(fs.readFileSync(path.join(here, "loadouts.json"), "utf8"));
const exceptions = JSON.parse(fs.readFileSync(path.join(here, "exceptions.json"), "utf8"));
const stances = {};
for (const f of fs.readdirSync(path.join(here, "stances"))) stances[f.replace(/\.json$/, "")] = JSON.parse(fs.readFileSync(path.join(here, "stances", f), "utf8"));

const MAX_POSE_ERROR = 3; // degrees, mean over the arm bones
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
const norm = (s) => String(s ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
// A weapon's parts are named after its model, less the class suffix some
// models carry (c_fireaxe_pyro is drawn from c_fireaxe_reference).
const keys = (held) => [norm(held), norm(held.replace(/_(scout|soldier|pyro|demo|heavy|engineer|medic|sniper|spy)$/, ""))];
const isHeld = (name, held) => keys(held).some((k) => norm(name).includes(k));

function angle(a, b) {
	const d = Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]) / (Math.hypot(...a) * Math.hypot(...b));
	return (2 * Math.acos(Math.min(1, d)) * 180) / Math.PI;
}

/** Reads a GLB: its JSON, and a reader for the first element of an accessor. */
function openGlb(file) {
	const b = fs.readFileSync(file);
	if (b.readUInt32LE(0) !== 0x46546c67) throw new Error("not a GLB");
	let off = 12, json, bin;
	while (off < b.length) {
		const len = b.readUInt32LE(off), type = b.readUInt32LE(off + 4);
		const chunk = b.subarray(off + 8, off + 8 + len);
		if (type === 0x4e4f534a) json = JSON.parse(chunk.toString("utf8"));
		else if (type === 0x004e4942) bin = chunk;
		off += 8 + len;
	}
	const views = new Map();
	const view = (i) => {
		if (views.has(i)) return views.get(i);
		const bv = json.bufferViews[i];
		const mx = bv.extensions?.EXT_meshopt_compression;
		let data;
		if (mx) {
			const src = new Uint8Array(bin.buffer, bin.byteOffset + (mx.byteOffset ?? 0), mx.byteLength);
			data = new Uint8Array(mx.count * mx.byteStride);
			MeshoptDecoder.decodeGltfBuffer(data, mx.count, mx.byteStride, src, mx.mode, mx.filter ?? "NONE");
			data = { bytes: data, stride: mx.byteStride };
		} else {
			data = { bytes: new Uint8Array(bin.buffer, bin.byteOffset + (bv.byteOffset ?? 0), bv.byteLength), stride: bv.byteStride };
		}
		views.set(i, data);
		return data;
	};
	const SIZE = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 };
	const COUNT = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
	const first = (ai) => {
		const a = json.accessors[ai];
		const { bytes, stride } = view(a.bufferView);
		const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
		const n = COUNT[a.type], s = SIZE[a.componentType];
		void stride;
		const out = [];
		for (let k = 0; k < n; k++) {
			const o = (a.byteOffset ?? 0) + k * s;
			let v;
			switch (a.componentType) {
				case 5126: v = dv.getFloat32(o, true); break;
				case 5122: v = dv.getInt16(o, true); if (a.normalized) v = Math.max(v / 32767, -1); break;
				case 5123: v = dv.getUint16(o, true); if (a.normalized) v /= 65535; break;
				case 5120: v = dv.getInt8(o); if (a.normalized) v = Math.max(v / 127, -1); break;
				case 5121: v = dv.getUint8(o); if (a.normalized) v /= 255; break;
				default: v = dv.getUint32(o, true);
			}
			out.push(v);
		}
		return out;
	};
	return { json, first };
}

/** What a robot model holds and how its arms stand in its idle clip. */
function readRobot(file) {
	const { json, first } = openGlb(file);
	const nodes = json.nodes ?? [];
	const arm = nodes.find((n) => n.name?.endsWith("_ARM"))?.name ?? "";
	const cls = CLASS.find(([re]) => re.test(arm))?.[1] ?? null;
	const skins = json.skins ?? [];
	const bodyIdx = skins.reduce((a, s, i) => (a < 0 || s.joints.length > skins[a].joints.length ? i : a), -1);
	const body = new Set(bodyIdx >= 0 ? skins[bodyIdx].joints : []);
	const held = nodes.filter((n) => {
		if (n.mesh === undefined || n.skin === undefined) return false;
		const mats = json.meshes[n.mesh].primitives.map((p) => json.materials?.[p.material]?.name ?? "");
		if (WORN.test(n.name ?? "") || mats.some((m) => WORN.test(m))) return false;
		if (mats.some((m) => WEAPON_MATERIAL.test(m))) return true;
		const j = skins[n.skin].joints;
		return n.skin !== bodyIdx && j.length <= 24 && isHeldSkin(j.map((x) => nodes[x].name ?? ""));
	}).map((n) => n.name ?? "");
	const anim = (json.animations ?? []).find((a) => a.name === "idle") ?? json.animations?.[0];
	const rot = new Map();
	for (const ch of anim?.channels ?? []) {
		if (ch.target.path !== "rotation" || !body.has(ch.target.node)) continue;
		rot.set(nodes[ch.target.node].name, first(anim.samplers[ch.sampler].output));
	}
	for (const i of body) if (!rot.has(nodes[i].name) && nodes[i].rotation) rot.set(nodes[i].name, nodes[i].rotation);
	return { cls, held, rot, broken: brokenSamplers(json) };
}

/** Animation channels whose keyframe times and values differ in count. The
 * browser hangs on them while it plays the model, and nothing is drawn. */
function brokenSamplers(json) {
	const nodes = json.nodes ?? [];
	const out = [];
	for (const a of json.animations ?? []) for (const ch of a.channels) {
		if (ch.target.path === "weights") continue;
		const s = a.samplers[ch.sampler];
		const times = json.accessors[s.input].count, values = json.accessors[s.output].count;
		if (values !== times * (s.interpolation === "CUBICSPLINE" ? 3 : 1)) out.push(`${nodes[ch.target.node]?.name} ${ch.target.path}`);
	}
	return out;
}

function poseError(r, slot) {
	const st = stances[r.cls]?.[slot];
	if (!st) return null;
	let sum = 0, n = 0;
	for (const [name, q] of r.rot) {
		if (!ARM.test(name) || !st[name]) continue;
		sum += angle(q, st[name].slice(0, 4));
		n++;
	}
	return n ? sum / n : null;
}

const fails = [];
// Every model in robots/, every other model loadouts.json lists, and every model the wiki draws.
const wikiRobots = path.join(repo, "wiki/src/lib/robots.json");
const wikiList = fs.existsSync(wikiRobots) ? JSON.parse(fs.readFileSync(wikiRobots, "utf8")) : [];
const wikiModels = new Map(wikiList.filter((r) => r.model).map((r) => [r.model.replace(/^\/models\//, ""), r.name]));
const files = [...new Set([
	...fs.readdirSync(path.join(dir, "robots")).filter((f) => f.endsWith(".glb")).map((f) => `robots/${f}`),
	...Object.keys(loadouts),
	...wikiModels.keys(),
])].sort();
let checked = 0, skipped = 0;
for (const f of files) {
	if (!fs.existsSync(path.join(dir, f))) {
		fails.push(`${f}: missing${wikiModels.has(f) ? ` (the wiki draws ${wikiModels.get(f)} with it)` : " (listed in loadouts.json)"}`);
		continue;
	}
	const ex = exceptions[f];
	const lo = loadouts[f];
	if (ex?.skip) { skipped++; continue; }
	if (!lo) { fails.push(`${f}: no loadout for this model. Add its robots to loadouts.json (from the popfiles) or a reason to exceptions.json.`); continue; }
	let r;
	try { r = readRobot(path.join(dir, f)); } catch (e) { fails.push(`${f}: cannot read (${e.message})`); continue; }
	if (!r.cls) { fails.push(`${f}: no robot class skeleton found`); continue; }
	const holds = (w) => r.held.some((n) => isHeld(n, w));
	const shows = (v) => (v.held ? holds(v.held) : r.held.length === 0);
	// A boss and its clones count as one robot.
	const distinct = new Set(lo.robots.map((n) => n.replace(/\s+clone$/i, ""))).size;
	const v = distinct > 1 ? lo.variants[0] : lo.variants.find(shows) ?? lo.variants[0];
	const who = distinct > 1 ? `the most common loadout of its ${distinct} robots` : lo.robots[0];
	checked++;
	if (r.broken.length) fails.push(`${f}: ${r.broken.length} animation channel(s) have a different number of values than keyframes (${r.broken.slice(0, 3).join(", ")}), so browsers never draw it`);
	if (ex?.weapon === "missing") {
		// No model of this weapon exists to give it: it must hold nothing wrong.
		if (r.held.length) fails.push(`${f}: holds ${r.held.join(", ")} but ${who} holds ${v.held} (no model for it, so it should hold nothing)`);
	} else if (!shows(v)) {
		fails.push(`${f}: holds ${r.held.length ? r.held.join(", ") : "nothing"} but ${who} holds ${v.held ?? "nothing"} (${v.slot})`);
	}
	const err = poseError(r, v.slot);
	if (err === null) fails.push(`${f}: no ${r.cls} stand pose for slot ${v.slot}`);
	else if (err > MAX_POSE_ERROR) fails.push(`${f}: arms are ${err.toFixed(1)}° off the ${r.cls} ${v.slot} stand pose (max ${MAX_POSE_ERROR}°)`);
}
for (const f of Object.keys(exceptions)) if (!files.includes(f)) fails.push(`${f}: in exceptions.json but no such model`);

if (fails.length) {
	console.error(`Robot models: ${fails.length} problem(s)\n  ` + fails.join("\n  "));
	console.error("Repair with: node scripts/robots/fix-robots.mjs (see scripts/robots/README.md)");
	process.exit(1);
}
console.log(`Robot models OK: ${checked} checked against the popfiles, ${skipped} skipped (see exceptions.json)`);
