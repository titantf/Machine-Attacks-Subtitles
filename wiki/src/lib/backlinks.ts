// "What links here", worked out at build time: every page's MDX is read for the internal links
// it writes out (markdown links, href="..." and <Main to="...">) and for the links its
// components draw (a <Cast> row links to its characters, an <Infobox> or <Appearances> to
// the character's episodes). The navbox is left out, or every page would link to every page.

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { appearancesOf, castOf } from "@/lib/cast";
import { byId, charUrl } from "@/lib/characters";
import { source } from "@/lib/source";

/** /wiki/episodes/ep8/#boss -> /episodes/ep8 */
function norm(href: string) {
	let u = href.split("#")[0].split("?")[0];
	if (u.startsWith("/wiki/") || u === "/wiki") u = u.slice(5) || "/";
	if (u.length > 1 && u.endsWith("/")) u = u.slice(0, -1);
	return u;
}

function linksIn(text: string) {
	const out = new Set<string>();
	const add = (h: string) => {
		if (h.startsWith("/") && !h.startsWith("//")) out.add(norm(h));
	};
	for (const m of text.matchAll(/\]\((\/[^)\s]*)\)/g)) add(m[1]);
	for (const m of text.matchAll(/\b(?:href|to)="(\/[^"]*)"/g)) add(m[1]);
	for (const m of text.matchAll(/<Cast\s+ep="([^"]+)"/g)) for (const c of castOf(m[1])) out.add(charUrl(c.id));
	for (const m of text.matchAll(/<(?:Infobox|Appearances)\s+id="([^"]+)"/g)) {
		const c = byId(m[1]);
		if (c) for (const a of appearancesOf(c)) out.add(`/episodes/${a.ep}`);
	}
	return out;
}

export type Backlink = { url: string; title: string; section?: string };

let index: Map<string, Backlink[]> | null = null;

/** The section name from a folder's meta.json ("Episodes", "Characters"), not its index page's title. */
function sectionOf(folder: string) {
	const meta = join(process.cwd(), "content", "docs", folder, "meta.json");
	if (!existsSync(meta)) return undefined;
	return (JSON.parse(readFileSync(meta, "utf8")) as { title?: string }).title;
}

type Node = { type: string; url?: string; index?: Node; children?: Node[] };

let orderCache: Map<string, number> | null = null;

/** Page URLs in sidebar order, url -> position. */
export function sidebarOrder() {
	if (orderCache) return orderCache;
	const out: string[] = [];
	const walk = (n: Node) => {
		if (n.type === "page" && n.url) out.push(n.url);
		if (n.index) walk(n.index);
		for (const c of n.children ?? []) walk(c);
	};
	walk(source.getPageTree() as unknown as Node);
	orderCache = new Map(out.map((u, i) => [u, i]));
	return orderCache;
}

function build() {
	const map = new Map<string, Backlink[]>();
	const pages = source.getPages();
	for (const p of pages) {
		const text = readFileSync(join(process.cwd(), "content", "docs", p.path), "utf8");
		// A page's section is its top folder ("Episodes" for the episode list too); the home,
		// Watch and Sources pages sit at the top and have none.
		const top = p.slugs.length > 0 ? sectionOf(p.slugs[0]) : undefined;
		for (const to of linksIn(text)) {
			if (to === p.url) continue;
			const list = map.get(to) ?? [];
			list.push({ section: top, title: p.data.title, url: p.url });
			map.set(to, list);
		}
	}
	const order = sidebarOrder();
	for (const list of map.values()) list.sort((a, b) => (order.get(a.url) ?? 0) - (order.get(b.url) ?? 0));
	return map;
}

/** The pages that link to this one, in sidebar order. */
export function backlinksTo(url: string): Backlink[] {
	index ??= build();
	return index.get(norm(url)) ?? [];
}
