// Who says what, and who shows up where. Read at build time from the campaign's own files:
// the rewritten subtitles (../Updated/*.cfg, one per map) and the mission files' robot list
// (robots.json). Nothing here is typed in by hand, so the pages follow the subtitles.

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { CHARACTERS, type Character } from "@/lib/characters";
import { episodes } from "@/lib/downloads";
import robots from "@/lib/robots.json";

type Row = { name: string; cls: string; giant: boolean; model: string; eps: Record<string, number> };

/** Episode order and titles, from the download list. */
export const EPISODES = episodes.map(([slug, ep, title]) => ({ slug, ep, title }));
const ORDER = new Map(EPISODES.map((e, i) => [e.slug, i]));
export const byEpisode = (a: string, b: string) => (ORDER.get(a) ?? 99) - (ORDER.get(b) ?? 99);
export const episodeOf = (slug: string) => EPISODES.find((e) => e.slug === slug);

/** mvm_ma_ep12b1_3_v3.cfg -> ep12b, mvm_ma_ep10b_3_v3.cfg -> ep10b, mvm_ma_ep1_3_v4.cfg -> ep1. */
function slugOf(file: string) {
	const m = /^mvm_ma_(ep\d+)(b)?/.exec(file);
	return m ? m[1] + (m[2] ?? "") : null;
}

export type Line = { ep: string; speaker: string; text: string };

let lines: Line[] | null = null;

/** Every spoken subtitle line in campaign order. Lines a map repeats are kept once. */
export function allLines(): Line[] {
	if (lines) return lines;
	const dir = join(process.cwd(), "..", "Updated");
	const out: Line[] = [];
	const files = readdirSync(dir)
		.filter((f) => f.endsWith(".cfg"))
		.sort((a, b) => byEpisode(slugOf(a) ?? "", slugOf(b) ?? "") || a.localeCompare(b, "en", { numeric: true }));
	for (const file of files) {
		const ep = slugOf(file);
		if (!ep) continue;
		const seen = new Set<string>();
		for (const raw of readFileSync(join(dir, file), "utf8").split(/\r?\n/)) {
			const m = /^\s*"[^"]+"\s+"([A-Z][A-Za-z ]{1,24}): (.+)"\s*$/.exec(raw);
			if (!m) continue;
			const speaker = m[1];
			// The files write a line break as \n
			const text = m[2].replace(/\s*\\n\s*/g, " ").trim();
			const key = `${speaker}|${text}`;
			if (seen.has(key)) continue;
			seen.add(key);
			out.push({ ep, speaker, text });
		}
	}
	lines = out;
	return out;
}

const speaks = (c: Character, l: Line) =>
	(c.speakers ?? []).some(([name, eps]) => name === l.speaker && (!eps || eps.includes(l.ep)));

/** This character's lines, in campaign order. */
export function linesOf(c: Character) {
	return allLines().filter((l) => speaks(c, l));
}

/** The mission files' rows that are this character, e.g. Duvada and Duvada Clone. */
function robotRows(c: Character) {
	if (!c.robots) return [];
	const re = new RegExp(c.robots);
	return (robots as Row[]).filter((r) => re.test(r.name));
}

export type Appearance = {
	ep: string;
	/** Boss or fight label from the character list. */
	fight?: string;
	/** Subtitle lines spoken in this episode. */
	lines: number;
	/** Mission file rows in this episode: name and health. */
	sent: { name: string; hp: number }[];
};

/** Every episode a character is in: as a fight, a speaker, or a robot the mission files send. */
export function appearancesOf(c: Character): Appearance[] {
	const map = new Map<string, Appearance>();
	const get = (ep: string) => {
		let a = map.get(ep);
		if (!a) map.set(ep, (a = { ep, lines: 0, sent: [] }));
		return a;
	};
	for (const [ep, label] of Object.entries(c.fights ?? {})) get(ep).fight = label;
	for (const l of linesOf(c)) get(l.ep).lines++;
	for (const r of robotRows(c)) for (const [ep, hp] of Object.entries(r.eps)) get(ep).sent.push({ name: r.name, hp });
	return [...map.values()].sort((a, b) => byEpisode(a.ep, b.ep));
}

/** The characters in an episode, in list order. */
export function castOf(ep: string) {
	return CHARACTERS.filter((c) => appearancesOf(c).some((a) => a.ep === ep));
}

export const epLabel = (slug: string) => {
	const e = episodeOf(slug);
	return e ? `Episode ${e.ep}` : slug;
};

/** "#boss" or "#bosses", whichever heading the episode page has, or "" when it has neither. */
export function bossAnchor(ep: string) {
	try {
		const text = readFileSync(join(process.cwd(), "content", "docs", "episodes", `${ep}.mdx`), "utf8");
		const m = /^## (Boss(?:es)?)\s*$/m.exec(text);
		return m ? `#${m[1].toLowerCase()}` : "";
	} catch {
		return "";
	}
}
