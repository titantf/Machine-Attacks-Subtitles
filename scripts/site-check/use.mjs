// Uses the live site the way a visitor does, at one width, and reports what does not work: buttons
// that do nothing, section links that land wrong, search (with and without results), the phone menu,
// the missing-page screen, and what is left after Back or a reload. Run by the "Site check" workflow:
//   WALK_WIDTH=390 node use.mjs
// Leaves a picture of each step in WALK_OUT. Reads the public site only.
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright-core";

const SITE = process.env.WALK_SITE || "https://ma.titan.tf";
const WIDTH = Number(process.env.WALK_WIDTH || 390);
const OUT = process.env.WALK_OUT || "walk";
const phone = WIDTH < 600;
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const context = await browser.newContext({ hasTouch: WIDTH < 800, isMobile: phone, viewport: { height: phone ? 844 : 900, width: WIDTH } });
const rows = [];
const note = (ok, what, more = "") => rows.push(`- ${ok ? "ok" : "**FAULT**"} ${what}${more ? `: ${more}` : ""}`);
const shot = (page, name) => page.screenshot({ path: `${OUT}/use-${WIDTH}-${name}.jpg`, quality: 60, type: "jpeg" });
const settle = (page, ms = 500) => page.waitForTimeout(ms);

/** Runs one part on a fresh page. A part that throws is a fault, and the others still run. */
async function part(name, run) {
	const page = await context.newPage();
	page.setDefaultTimeout(8000);
	page.on("pageerror", (e) => note(false, `${name}: page error`, e.message.slice(0, 160)));
	try {
		await run(page);
	} catch (e) {
		note(false, name, e.message.split("\n").slice(0, 3).join(" ").slice(0, 300));
		await shot(page, `fault-${name.replace(/\W+/g, "-")}`).catch(() => {});
	}
	await page.close();
}
const open = async (page, path) => {
	await page.goto(SITE + path, { waitUntil: "load" });
	await settle(page, 900);
};
/** Waits until a smooth scroll has come to rest. */
const rest = (page) => page.evaluate(async () => {
	const t0 = performance.now();
	let last = -1;
	let same = 0;
	while (same < 6 && performance.now() - t0 < 8000) {
		same = scrollY === last ? same + 1 : 0;
		last = scrollY;
		await new Promise((r) => setTimeout(r, 100));
	}
});
/** The runner has no graphics chip, so the site keeps its pictures there. This lets the 3D run anyway. */
const allow3d = (page) => page.addInitScript(() => {
	const get = HTMLCanvasElement.prototype.getContext;
	HTMLCanvasElement.prototype.getContext = function (type, options) {
		return get.call(this, type, options && { ...options, failIfMajorPerformanceCaveat: false });
	};
	for (const kind of [WebGLRenderingContext, WebGL2RenderingContext]) {
		const ask = kind.prototype.getParameter;
		kind.prototype.getParameter = function (what) {
			const answer = ask.call(this, what);
			return typeof answer === "string" ? answer.replace(/swiftshader|software/gi, "graphics chip") : answer;
		};
	}
});

const parts = [
	["section links", async (page) => {
		await open(page, "/");
		for (const link of await page.locator(".bar nav a[href^='#']").all()) {
			if (!(await link.isVisible())) continue;
			const href = await link.getAttribute("href");
			await link.click();
			await settle(page, 300);
			await rest(page);
			const at = await page.evaluate((h) => {
				const bar = document.querySelector(".bar").getBoundingClientRect();
				const head = document.querySelector(h).querySelector("h2, h3").getBoundingClientRect();
				return { bar: getComputedStyle(document.querySelector(".bar")).position === "static" ? 0 : Math.round(bar.bottom), tall: innerHeight, top: Math.round(head.top) };
			}, href);
			if (at.top < at.bar || at.top >= at.tall) await shot(page, `lands${href.replace(/\W/g, "-")}`);
			note(at.top >= at.bar && at.top < at.tall, `home ${href}`, `heading at ${at.top}, bar ends ${at.bar}`);
		}
		await shot(page, "home-play");
	}],
	["robot and class pickers", async (page) => {
		await open(page, "/");
		for (const list of ["#reapers", "[data-picker]"]) {
			const tabs = page.locator(`${list} [role=tab]`);
			const n = await tabs.count();
			let bad = [];
			for (let i = 0; i < n; i++) {
				await tabs.nth(i).click();
				await settle(page, 250);
				const ok = await tabs.nth(i).evaluate((t) => {
					const panel = document.getElementById(t.getAttribute("aria-controls"));
					return t.getAttribute("aria-selected") === "true" && panel?.checkVisibility({ checkVisibilityCSS: true });
				});
				if (!ok) bad.push(await tabs.nth(i).getAttribute("id"));
			}
			note(n > 0 && !bad.length, `${list}: ${n} choices`, bad.join(" "));
			await settle(page, 1500);
			await shot(page, `home-${list.replace(/\W/g, "")}`);
		}
		const picked = () => page.evaluate(() => [...document.querySelectorAll("[role=tab][aria-selected=true]")].map((t) => t.id).join(" "));
		const before = await picked();
		const y = await page.evaluate(() => scrollY);
		await page.goto(`${SITE}/wiki/`, { waitUntil: "load" });
		await page.goBack({ waitUntil: "load" });
		await settle(page, 1500);
		const y2 = await page.evaluate(() => scrollY);
		note(Math.abs(y2 - y) < 400, "home: place on the page after Back", `${y} then ${y2}`);
		note((await picked()) === before, "home: picks after Back", `${before} then ${await picked()}`);
		await page.reload({ waitUntil: "load" });
		await settle(page, 1500);
		await rest(page);
		note(Math.abs((await page.evaluate(() => scrollY)) - y) < 400, "home: place after a reload", `${y} then ${await page.evaluate(() => scrollY)}`);
	}],
	["sound switch", async (page) => {
		for (const path of ["/", "/wiki/"]) {
			await open(page, path);
			const b = page.locator("[data-sound]").first();
			const was = await b.getAttribute("aria-pressed");
			await b.click();
			await settle(page, 300);
			const now = await b.getAttribute("aria-pressed");
			await shot(page, `sound${path.replace(/\W/g, "")}`);
			await page.mouse.move(2, 500);
			await page.keyboard.press("Escape");
			await settle(page, 400);
			note((await page.locator("[data-volume]").locator("visible=true").count()) === 0, `volume slider on ${path} closes with Escape`);
			await page.reload({ waitUntil: "load" });
			await settle(page, 900);
			const kept = await page.locator("[data-sound]").first().getAttribute("aria-pressed");
			note(was !== now && kept === now, `sound switch on ${path}`, `${was}, clicked ${now}, reloaded ${kept}`);
		}
	}],
	["search", async (page) => {
		await open(page, "/wiki/");
		const find = page.locator(".ma-wiki-find, button[data-search-full], button[data-search]");
		await find.locator("visible=true").first().click();
		const box = page.locator("[role=dialog] input").first();
		await box.fill("duvada");
		await settle(page, 2500);
		await shot(page, "search-results");
		const hits = page.locator("[role=dialog] button, [role=dialog] a, [role=dialog] [role=option]");
		note((await hits.count()) > 1, "search: duvada", `${await hits.count()} rows`);
		await box.fill("zzqqxx");
		await settle(page, 2000);
		await shot(page, "search-nothing");
		const text = await page.locator("[role=dialog]").first().innerText();
		note(/no results|nothing|not found/i.test(text), "search: a word that is nowhere", text.replace(/\s+/g, " ").slice(0, 120));
		await box.fill("duvada");
		await settle(page, 2000);
		await box.press("Enter");
		await page.waitForURL(/wiki\/.+/, { timeout: 8000 });
		// The runner is slow to end the closing fade.
		await page.waitForFunction(() => ![...document.querySelectorAll("[role=dialog]")].some((d) => d.checkVisibility()), null, { timeout: 10_000 }).catch(() => {});
		note((await page.locator("[role=dialog]").locator("visible=true").count()) === 0, "search: Enter opens the page and closes the search", page.url());
		await page.goBack();
		await settle(page);
		note(new URL(page.url()).pathname === "/wiki/", "search: Back returns to the wiki", page.url());
	}],
	["wiki menu", async (page) => {
		await open(page, "/wiki/episodes/ep15/");
		if (WIDTH < 768) {
			await page.locator("button[aria-label*=idebar]").locator("visible=true").first().click();
			await settle(page, 700);
		}
		await shot(page, "menu");
		const link = page.locator("aside a[href='/wiki/episodes/ep14/'], #nd-sidebar-mobile a[href='/wiki/episodes/ep14/'], #nd-sidebar a[href='/wiki/episodes/ep14/']").locator("visible=true").first();
		await link.click();
		await page.waitForURL(/ep14/);
		await settle(page, 700);
		await shot(page, "menu-after");
		note((await page.evaluate(() => scrollY)) < 5, "menu: Episode 14 opens at the top");
		if (WIDTH < 768) note((await page.locator("#nd-sidebar-mobile").locator("visible=true").count()) === 0, "menu: closes after a pick");
	}],
	["on this page", async (page) => {
		await open(page, "/wiki/episodes/ep15/");
		const pop = page.locator("[data-toc-popover-trigger], #nd-tocnav button").locator("visible=true").first();
		if (await pop.count()) {
			await pop.click();
			await settle(page);
			await shot(page, "toc");
		}
		const link = page.locator("[data-toc-popover-content] a[href^='#'], #nd-toc a[href^='#']").locator("visible=true").nth(2);
		const href = await link.getAttribute("href");
		await link.click();
		await settle(page, 1200);
		await shot(page, "toc-after");
		const top = await page.evaluate((h) => {
			const el = document.getElementById(decodeURIComponent(h.slice(1)));
			const box = el.getBoundingClientRect();
			const over = document.elementFromPoint(box.left + 5, box.top + box.height / 2);
			return { seen: Boolean(over && (el.contains(over) || over.contains(el))), top: Math.round(box.top) };
		}, href);
		note(top.seen, `on this page: ${href}`, `heading at ${top.top}`);
		const y = await page.evaluate(() => scrollY);
		await page.reload({ waitUntil: "load" });
		await settle(page, 1200);
		note(Math.abs((await page.evaluate(() => scrollY)) - y) < 400, "wiki: place after a reload", `${y} then ${await page.evaluate(() => scrollY)}`);
		await page.evaluate(() => scrollTo({ behavior: "instant", top: 2500 }));
		await settle(page);
		const y1 = await page.evaluate(() => scrollY);
		// A click from the page itself: Playwright's own click would scroll to the link first.
		await page.locator("#nd-page a[href^='/wiki/']").last().evaluate((a) => a.click());
		await settle(page, 1200);
		await page.goBack();
		await settle(page, 1800);
		note(Math.abs((await page.evaluate(() => scrollY)) - y1) < 600, "wiki: place after Back", `${y1} then ${await page.evaluate(() => scrollY)}`);
	}],
	["missing pages", async (page) => {
		for (const path of ["/no-such-page", "/wiki/no-such-page/"]) {
			await page.goto(SITE + path, { waitUntil: "load" });
			await settle(page);
			await shot(page, `missing${path.replace(/\W/g, "")}`);
			const own = await page.evaluate(() => (/GitHub Pages/.test(document.title) ? 0 : document.querySelectorAll("a[href='/'], a[href='/wiki/']").length));
			note(own > 0, `missing page ${path}`, own ? "own page with a way back" : `${await page.title()}, no way back`);
		}
	}],
	["3D robots", async (page) => {
		await allow3d(page);
		await open(page, "/wiki/episodes/ep4/");
		const deck = page.locator(".ma-deck").first();
		await deck.scrollIntoViewIfNeeded();
		await deck.locator("[data-ready]").waitFor({ timeout: 30_000 });
		await deck.locator("li button").nth(3).evaluate((b) => b.click());
		await settle(page, 6000);
		await shot(page, "deck-3d");
		const picked = () => page.locator(".ma-deck").first().locator("[aria-pressed=true] b").innerText();
		const was = await picked();
		await page.goto(`${SITE}/wiki/`, { waitUntil: "load" });
		await page.goBack({ waitUntil: "load" });
		await settle(page, 2500);
		const now = await picked();
		note(was === now, "robot list: pick after Back", `${was} then ${now}`);
	}],
	["3D robot that does not arrive", async (page) => {
		await allow3d(page);
		await page.route(/\.glb/, (r) => r.abort());
		await open(page, "/wiki/episodes/ep4/");
		const deck = page.locator(".ma-deck").first();
		await deck.scrollIntoViewIfNeeded();
		const again = deck.getByRole("button", { name: "Try again" });
		await again.waitFor({ timeout: 30_000 });
		await shot(page, "deck-failed");
		await page.unroute(/\.glb/);
		await again.click();
		await deck.locator("[data-ready]").waitFor({ timeout: 30_000 });
		await settle(page, 1500);
		await shot(page, "deck-again");
		note((await again.count()) === 0, "robot list: Try again brings the model");
	}],
	["no 3D and no sound script", async (page) => {
		await page.route(/\/(stage|sound|arena)\.js/, (r) => r.abort());
		await open(page, "/wiki/episodes/ep4/");
		const deck = page.locator(".ma-deck").first();
		await deck.scrollIntoViewIfNeeded();
		await settle(page, 1200);
		await shot(page, "deck-off");
		note((await deck.locator("li").count()) > 0, "robot list without 3D still lists its robots");
	}],
];

// Every kind of button on the pages that have them: a click must change something.
for (const path of ["/", "/wiki/", "/wiki/guide/getting-started/", "/wiki/guide/secrets/", "/wiki/episodes/ep4/", "/wiki/episodes/ep15/", "/wiki/robots/common-robots/", "/wiki/robots/reapers/", "/wiki/characters/soldier/", "/wiki/watch/"])
	parts.push([`buttons on ${path}`, async (page) => {
		await open(page, path);
		await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: SITE }).catch(() => {});
		// Not the parts that wait hidden for a closed side bar.
		const handles = await page.locator(":is(button, summary, [role=button]):not([inert] *)").locator("visible=true").all();
		const seen = {};
		const dead = [];
		let unnamed = 0;
		for (const b of handles) {
			const kind = await b.evaluate((e) => `${e.tagName} ${String(e.className).slice(0, 60)} ${e.getAttribute("role") ?? ""}`).catch(() => null);
			if (!kind || (seen[kind] = (seen[kind] ?? 0) + 1) > 3) continue;
			const name = await b.evaluate((e) => (e.getAttribute("aria-label") || e.textContent || e.title || "").trim().slice(0, 40)).catch(() => "");
			if (!name) unnamed++;
			if (await b.isDisabled().catch(() => true)) continue;
			await page.evaluate(() => {
				window.__changed = 0;
				window.__watch?.disconnect();
				window.__watch = new MutationObserver((l) => (window.__changed += l.length));
				window.__watch.observe(document, { attributes: true, characterData: true, childList: true, subtree: true });
			});
			// Already picked: nothing should change.
			if (await b.evaluate((e) => e.getAttribute("aria-selected") === "true" || (e.getAttribute("aria-pressed") === "true" && !e.hasAttribute("data-sound")))) continue;
			const clicked = await b.click({ timeout: 10_000 }).then(() => true, (e) => e.message.split("\n").find((l) => /intercepts|outside|not stable/.test(l)) ?? e.message.trim().split("\n").at(-1));
			await settle(page, 350);
			const changed = await page.evaluate(() => window.__changed ?? 1).catch(() => 1);
			if (clicked !== true || !changed) dead.push(`${name || kind} (${clicked === true ? "nothing changed" : clicked.trim().slice(0, 120)})`);
			await page.keyboard.press("Escape");
			// Off the button, so a hover panel closes before the next one.
			await page.mouse.move(2, 500);
			await page.evaluate(() => document.activeElement?.blur()).catch(() => {});
			await settle(page, 300);
		}
		note(!dead.length && !unnamed, `buttons on ${path}: ${handles.length}`, [...dead, unnamed ? `${unnamed} without a name` : ""].filter(Boolean).join("; "));
	}]);

const queue = [...parts];
await Promise.all(Array.from({ length: 2 }, async () => {
	while (queue.length) await part(...queue.shift());
}));
await browser.close();
const report = [`## Using the site at ${WIDTH} px`, "", ...rows.sort((a, b) => b.includes("FAULT") - a.includes("FAULT")), ""].join("\n");
writeFileSync(`${OUT}/use-${WIDTH}.md`, report);
if (process.env.GITHUB_STEP_SUMMARY) writeFileSync(process.env.GITHUB_STEP_SUMMARY, report, { flag: "a" });
console.log(report);
