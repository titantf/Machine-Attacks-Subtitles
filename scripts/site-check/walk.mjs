// Opens every page of the live site at one width and reports what a visitor would trip over:
// sideways scrolling, cut text, broken pictures, page errors and dead links. Run by the
// "Site check" workflow in the Playwright image:
//   WALK_WIDTH=390 node walk.mjs
// `WALK_SCHEME` light or dark, `WALK_OUT` the folder for the report and full-page pictures,
// `WALK_LINKS=1` also asks every other site we link to. Reads the public site only.
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright-core";

const SITE = process.env.WALK_SITE || "https://ma.titan.tf";
const WIDTH = Number(process.env.WALK_WIDTH || 390);
const SCHEME = process.env.WALK_SCHEME || "dark";
const OUT = process.env.WALK_OUT || "walk";
const HEIGHTS = { 390: 844, 768: 1024, 1024: 768, 1440: 900 };
const AT_ONCE = 4;
mkdirSync(OUT, { recursive: true });

const xml = await (await fetch(`${SITE}/sitemap.xml`)).text();
const pages = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
pages.push(`${SITE}/wiki/no-such-page/`, `${SITE}/no-such-page`);

/** In the page: everything that is wider than its room. */
function measure() {
	const wide = document.documentElement.clientWidth;
	const label = (el) => {
		const cls = typeof el.className === "string" && el.className ? `.${el.className.trim().split(/\s+/).slice(0, 3).join(".")}` : "";
		return `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ""}${cls} "${(el.textContent || el.alt || "").trim().replace(/\s+/g, " ").slice(0, 50)}"`;
	};
	const shown = (el) => el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
	const scrolls = (el) => {
		for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
			const x = getComputedStyle(p).overflowX;
			if (x !== "visible") return true;
		}
		return false;
	};
	const found = { cut: [], outside: [], scrollers: [], small: [] };
	for (const el of document.body.querySelectorAll("*")) {
		if (el.closest("svg, canvas, [aria-hidden=true], .skip") || !shown(el)) continue;
		const box = el.getBoundingClientRect();
		if (box.width < 2 || box.height < 2) continue;
		const style = getComputedStyle(el);
		if (box.right > wide + 1 && style.position !== "fixed" && !scrolls(el)) found.outside.push(`${label(el)} +${Math.round(box.right - wide)}`);
		const text = [...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim());
		if (text && el.scrollWidth > el.clientWidth + 1 && el.clientWidth && style.display !== "inline" && ["hidden", "clip"].includes(style.overflowX)) found.cut.push(`${label(el)} ${el.scrollWidth}>${el.clientWidth}`);
		if (text && el.scrollHeight > el.clientHeight + 4 && el.clientHeight && ["hidden", "clip"].includes(style.overflowY)) found.cut.push(`${label(el)} tall ${el.scrollHeight}>${el.clientHeight}`);
		if (["auto", "scroll"].includes(style.overflowX) && el.scrollWidth > el.clientWidth + 1) found.scrollers.push(`${label(el)} ${el.scrollWidth}>${el.clientWidth}`);
		if (el.matches("a, button, [role=button], input, select") && style.display !== "inline" && (box.width < 24 || box.height < 24)) found.small.push(`${label(el)} ${Math.round(box.width)}x${Math.round(box.height)}`);
	}
	return {
		broken: [...document.images].filter((i) => i.complete && !i.naturalWidth && i.src).map((i) => i.src),
		found,
		ids: [...document.querySelectorAll("[id]")].map((e) => e.id),
		links: [...document.querySelectorAll("a[href]")].map((a) => a.href),
		sideways: document.documentElement.scrollWidth - wide,
		title: document.title,
	};
}

const browser = await chromium.launch();
const context = await browser.newContext({ colorScheme: SCHEME, isMobile: WIDTH < 600, hasTouch: WIDTH < 800, viewport: { height: HEIGHTS[WIDTH] ?? 900, width: WIDTH } });
const results = {};
const queue = [...pages];

// The host answers 429 when one visitor opens this many pages at once. That says nothing about
// the page, so everyone waits a minute and the page is opened again, up to five times.
const PAUSE_MS = 65_000;
const tries = {};
let quietUntil = 0;
const turnedAway = (r) => r && (r.status === 429 || r.errors.some((e) => e.startsWith("429 ")));

async function visit(url) {
	await new Promise((done) => setTimeout(done, Math.max(0, quietUntil - Date.now())));
	const page = await context.newPage();
	const errors = [];
	page.on("pageerror", (e) => errors.push(`error: ${e.message.slice(0, 160)}`));
	page.on("console", (m) => m.type() === "error" && errors.push(`console: ${m.text().slice(0, 160)}`));
	page.on("response", (r) => r.status() >= 400 && r.url() !== url && errors.push(`${r.status()} ${r.url()}`));
	try {
		const answer = await page.goto(url, { timeout: 45_000, waitUntil: "load" });
		await page.evaluate(async () => {
			for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight * 0.8) {
				scrollTo({ behavior: "instant", top: y });
				await new Promise((r) => setTimeout(r, 90));
			}
			await Promise.race([Promise.all([...document.images].map((i) => i.decode().catch(() => 0))), new Promise((r) => setTimeout(r, 4000))]);
			scrollTo({ behavior: "instant", top: 0 });
		});
		await page.waitForTimeout(300);
		results[url] = { ...(await page.evaluate(measure)), errors, status: answer.status() };
		const name = new URL(url).pathname.replace(/^\/|\/$/g, "").replace(/\//g, "_") || "home";
		await page.screenshot({ fullPage: true, path: `${OUT}/${WIDTH}-${name}.jpg`, quality: 55, type: "jpeg" });
	} catch (e) {
		results[url] = { ...results[url], errors: [...errors, `walk: ${e.message.slice(0, 200)}`] };
	}
	await page.close();
}
await Promise.all(Array.from({ length: AT_ONCE }, async () => {
	while (queue.length) {
		const url = queue.shift();
		await visit(url);
		tries[url] = (tries[url] ?? 0) + 1;
		if (turnedAway(results[url]) && tries[url] < 5) {
			quietUntil = Math.max(quietUntil, Date.now() + PAUSE_MS);
			queue.push(url);
		}
	}
}));
await browser.close();

// Links: our own must be a page we walked or a file that answers, and a #part must exist there.
const bare = (href) => href.split("#")[0];
const from = {};
for (const [url, r] of Object.entries(results)) for (const href of new Set(r.links ?? [])) (from[href] ??= []).push(url);
const dead = [];
const asked = new Map();
const ask = (href) => {
	if (!asked.has(href)) asked.set(href, fetch(href, { headers: { "user-agent": "Mozilla/5.0 (X11; Linux x86_64) Chrome/140 Safari/537.36" }, signal: AbortSignal.timeout(20_000) }).then((r) => r.status, (e) => e.name));
	return asked.get(href);
};
const all = Object.keys(from).filter((h) => h.startsWith("http"));
for (let i = 0; i < all.length; i += 12) {
	await Promise.all(all.slice(i, i + 12).map(async (href) => {
		const own = href.startsWith(SITE);
		if (!own && !process.env.WALK_LINKS) return;
		const at = bare(href);
		const hash = decodeURIComponent(href.split("#")[1] ?? "");
		// A video's own page answers 200 even when the video is gone; the embed address does not.
		const video = at.match(/youtube\.com\/watch\?v=([\w-]+)/)?.[1];
		const status = results[at]?.status ?? (await ask(video ? `https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v=${video}` : at));
		if (status !== 200) dead.push(`${status} ${href} on ${from[href].slice(0, 2).join(" ")}`);
		else if (own && hash && results[at]?.ids && !results[at].ids.includes(hash)) dead.push(`no #${hash} on ${at}, linked from ${from[href].slice(0, 2).join(" ")}`);
	}));
}

const lines = [`## ${WIDTH} px, ${SCHEME}: ${pages.length} pages`, ""];
const group = (name, pick, most = 6) => {
	const byText = {};
	for (const [url, r] of Object.entries(results)) for (const t of pick(r) ?? []) (byText[t] ??= []).push(new URL(url).pathname);
	const rows = Object.entries(byText);
	lines.push(`### ${name}: ${rows.length}`, ...rows.slice(0, 60).map(([t, on]) => `- ${t} (${on.length}: ${on.slice(0, most).join(" ")})`), "");
};
group("Not a 200", (r) => (r.status === 200 ? [] : [String(r.status)]));
group("Page scrolls sideways", (r) => (r.sideways > 0 ? [`${r.sideways} px`] : []), 70);
group("Outside the screen", (r) => r.found?.outside.slice(0, 5));
group("Cut text", (r) => r.found?.cut);
group("Broken pictures", (r) => r.broken);
group("Errors", (r) => r.errors);
group("Scrolls inside the page", (r) => r.found?.scrollers, 3);
if (WIDTH < 800) group("Small to tap", (r) => r.found?.small, 3);
lines.push(`### Dead links: ${dead.length}`, ...dead.map((d) => `- ${d}`), "");
const report = lines.join("\n");
writeFileSync(`${OUT}/report-${WIDTH}-${SCHEME}.md`, report);
if (process.env.GITHUB_STEP_SUMMARY) writeFileSync(process.env.GITHUB_STEP_SUMMARY, report, { flag: "a" });
console.log(report);
