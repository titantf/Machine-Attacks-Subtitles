// Every robot of the Machine Attacks mission files, resolved the way TF2
// equips a TFBot (robot-loadout.ts): which weapon it holds and the stand
// pose that weapon's anim slot gives it.
//   bun tools/loadouts.ts <population dir> <tf dir> <robots.json> <out.json>   (run from a Renown checkout)
import { readdirSync, readFileSync, writeFileSync } from "node:fs";

import { CLASS_NAMES, finishBot, resolveBot } from "./popfile-bots";
import { type Kv, loadTemplates, lower } from "./popfile-kv";
import { itemDefindex, resolveLoadout } from "./robot-loadout";
import { buildCatalogs } from "./tf-items/catalog";
import { text } from "./tf-schema/keyvalues";
import { readTfSchema } from "./tf-schema/schema";

const [popDir, tfDir, robotsPath, outPath] = process.argv.slice(2);
if (!(popDir && tfDir && robotsPath && outPath)) {
	console.error("usage: loadouts.ts <population dir> <tf dir> <robots.json> <out.json>");
	process.exit(2);
}
const schema = readTfSchema(tfDir);
const source = { catalogs: buildCatalogs(schema), schema };
const robots: { name: string; cls: string; giant: boolean; model: string; eps: Record<string, number> }[] =
	JSON.parse(readFileSync(robotsPath, "utf8"));

/** Every TFBot block a mission spawns (not its Templates). */
function* tfbots(kv: Kv): Generator<Kv> {
	for (const [key, value] of kv) {
		if (!Array.isArray(value) || lower(key) === "templates") continue;
		if (lower(key) === "tfbot") yield value;
		yield* tfbots(value);
	}
}

const EP = /^mvm_ma_(ep\d+b?)/;
// The newest version of each mission last, so it wins.
const version = (f: string) => Number(f.match(/_v(\d+)/)?.[1] ?? 0);
const files = readdirSync(popDir)
	.filter((f) => EP.test(f) && f.endsWith(".pop"))
	.sort((a, b) => version(a) - version(b) || a.localeCompare(b));

type Found = { file: string; held: string | null; pose: string | null; heldModel: string | null; restriction: string | null; skipped?: string[]; error?: string };
/** A robot is its name, class and size: missions reuse a name across classes. */
const keyOf = (name: string, cls: string, giant: boolean) =>
	`${lower(name)}|${CLASS_NAMES[lower(cls)] ?? cls}|${giant ? "giant" : "small"}`;
const MEDIGUN = "tf_weapon_medigun";
const itemClass = (id: number) => {
	const raw = source.schema.items[String(id)];
	const item = typeof raw === "object" ? source.schema.resolve(raw) : undefined;
	return (item ? text(item, "item_class") : undefined)?.toLowerCase() ?? "";
};
const byName = new Map<string, Found[]>();
// A boss named "Slayer(Reaper)" in its mission is "Slayer" on the site.
const byBase = new Map<string, Found[]>();
const base = (name: string) => name.replace(/\s*\([^)]*\)\s*$/, "");
for (const file of files) {
	const templates = new Map<string, Kv>();
	const { schedule } = loadTemplates(popDir, file, templates);
	for (const raw of tfbots(schedule)) {
		const bot = finishBot(resolveBot(raw, templates));
		// TF2 skips an Item line items_game.txt has no item for (it logs a
		// warning and the robot keeps what it had).
		const unknown = bot.items.filter((name) => !itemDefindex(source.schema, name));
		bot.items = bot.items.filter((name) => itemDefindex(source.schema, name));
		const giant = bot.attributes.some((a) => lower(a) === "miniboss");
		const key = keyOf(bot.name, bot.className, giant);
		let found: Found;
		try {
			const l = resolveLoadout(source, bot);
			// A medic robot with a medigun and no other weapon rule switches to
			// the medigun to heal as soon as it spawns, so that is what it shows.
			const medigun = l.items.find((i) => i.slot === "secondary" && itemClass(i.id) === MEDIGUN);
			if (medigun && (!l.restriction || l.restriction === "secondary")) {
				l.held = "secondary";
				l.pose = medigun.anim ?? "secondary";
			}
			const heldItem = l.held ? l.items.find((i) => i.slot === l.held) : undefined;
			found = { file, held: l.held, pose: l.pose, heldModel: heldItem?.model ?? null, restriction: bot.weaponRestrictions, ...(unknown.length ? { skipped: unknown } : {}) };
		} catch (e) {
			found = { file, held: null, pose: null, heldModel: null, restriction: bot.weaponRestrictions, error: String((e as Error).message) };
		}
		const list = byName.get(key) ?? [];
		list.push(found);
		byName.set(key, list);
		if (base(bot.name) !== bot.name) {
			const bk = keyOf(base(bot.name), bot.className, giant);
			byBase.set(bk, [...(byBase.get(bk) ?? []), found]);
		}
	}
}

const out = robots.map((r) => {
	// The site sizes a few robots by health, not by MiniBoss; fall back to
	// the other size when only that one exists.
	const list =
		byName.get(keyOf(r.name, r.cls, r.giant)) ??
		byName.get(keyOf(r.name, r.cls, !r.giant)) ??
		byBase.get(keyOf(r.name, r.cls, r.giant)) ??
		byBase.get(keyOf(r.name, r.cls, !r.giant)) ??
		[];
	const kinds = new Map<string, Found & { files: string[] }>();
	for (const f of list) {
		const k = `${f.held}|${f.pose}|${f.heldModel}|${f.error ?? ""}`;
		const seen = kinds.get(k);
		if (seen) seen.files.push(f.file);
		else kinds.set(k, { ...f, files: [f.file] });
	}
	// Most spawns first: that is the robot as players meet it.
	const variants = [...kinds.values()].sort((a, b) => b.files.length - a.files.length);
	return { name: r.name, cls: r.cls, giant: r.giant, model: r.model, variants };
});
writeFileSync(outPath, `${JSON.stringify(out, null, 1)}\n`);
const missing = out.filter((r) => r.variants.length === 0).map((r) => r.name);
const mixed = out.filter((r) => r.variants.length > 1).map((r) => r.name);
console.log(`${out.length} robots, ${missing.length} not found, ${mixed.length} with more than one loadout`);
if (missing.length) console.log("not found:", missing.join(", "));
