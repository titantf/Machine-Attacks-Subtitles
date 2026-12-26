// The Reapers arena. Without JS every mission file shows as a card. With JS the
// portraits become tabs: the picked Reaper stands on the stage (the game's own
// model in 3D where the device can draw it, its render otherwise) and its file
// shows beside it. With sound on, the Reaper says one of its lines when you pick
// it or click it, in the giant voice the bosses use in the game.
import { say } from "./sound.js";

const arena = document.querySelector("[data-arena]");
if (arena) {
	// The most health any Reaper starts with. The bar grows with the square root, so
	// Spencer's millions leave the others more than a sliver.
	const TOP_HP = 8000000;
	const tabs = [...arena.querySelectorAll('[role="tab"]')];
	const stageEl = arena.querySelector("[data-stage]");
	const ghost = arena.querySelector("[data-ghost]");
	const bossName = arena.querySelector("[data-boss-name]");
	const bossHp = arena.querySelector("[data-boss-hp]");
	const bossFill = arena.querySelector("[data-boss-fill]");
	const still = arena.querySelector("[data-still]");
	const canvas = arena.querySelector("[data-gl]");
	const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
	const fileOf = (tab) => document.getElementById(tab.getAttribute("aria-controls"));
	const speak = (tab) => say(tab.querySelector("small")?.textContent, true);

	let stage = null;
	let picked = tabs[0];
	const KEPT = "ma-reaper";

	async function stand(file) {
		if (!stage) return;
		stageEl.classList.add("loading");
		try {
			const mine = await stage.load(file.dataset.model);
			if (mine && fileOf(picked) === file) {
				stageEl.classList.add("gl-ready");
				stageEl.classList.remove("loading");
			}
		} catch {
			// The render stays up if a model fails to load.
			if (fileOf(picked) === file) stageEl.classList.remove("gl-ready", "loading");
		}
	}

	function keepInView(tab, behavior = reduced ? "auto" : "smooth") {
		const roll = tab.parentElement;
		if (roll.scrollWidth <= roll.clientWidth) return;
		const left = tab.offsetLeft - roll.offsetLeft - (roll.clientWidth - tab.offsetWidth) / 2;
		roll.scrollTo({ left, behavior });
	}

	function show(tab, focus) {
		picked = tab;
		for (const t of tabs) {
			const on = t === tab;
			t.setAttribute("aria-selected", String(on));
			t.tabIndex = on ? 0 : -1;
			fileOf(t).classList.toggle("on", on);
		}
		const file = fileOf(tab);
		const name = file.dataset.name;
		const hp = Number(file.dataset.hp);
		ghost.textContent = name;
		ghost.style.setProperty("--len", String(name.length));
		// The boss bar shows the same class emblem as the file card.
		const icon = file.querySelector("h3 .ci");
		const emblem = icon?.cloneNode();
		if (emblem) emblem.loading = still.loading;
		bossName.replaceChildren(...(emblem ? [emblem] : []), name);
		bossHp.textContent = hp.toLocaleString("en-US");
		bossFill.style.setProperty("--hp", String(Math.sqrt(hp / TOP_HP)));
		const art = file.querySelector(".still");
		still.src = art.getAttribute("src");
		still.alt = art.alt;
		canvas.setAttribute("aria-label", `${art.alt}, in 3D. Drag to turn.`);
		if (focus) tab.focus();
		stand(file);
	}

	tabs.forEach((t, n) => {
		const pick = (tab, focus) => {
			if (tab !== picked) speak(tab);
			// The first Reaper's pictures wait until the arena is near. A picked one shows at once.
			still.loading = "eager";
			show(tab, focus);
			keepInView(tab);
			try {
				sessionStorage.setItem(KEPT, tab.id);
			} catch {}
		};
		t.addEventListener("click", () => pick(t));
		t.addEventListener("keydown", (e) => {
			const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
			if (step) {
				e.preventDefault();
				pick(tabs[(n + step + tabs.length) % tabs.length], true);
			} else if (e.key === "Home" || e.key === "End") {
				e.preventDefault();
				pick(tabs[e.key === "Home" ? 0 : tabs.length - 1], true);
			}
		});
		const warm = () => stage?.prefetch(fileOf(t).dataset.model);
		t.addEventListener("pointerenter", warm);
		t.addEventListener("focus", warm);
	});

	arena.classList.add("js");
	// Back or a reload brings the last picked Reaper back.
	let kept = null;
	try {
		kept = sessionStorage.getItem(KEPT);
	} catch {}
	const first = tabs.find((t) => t.id === kept) ?? tabs[0];
	show(first);
	if (first !== tabs[0]) keepInView(first, "auto");

	// The 3D stage loads only when the arena comes near the screen, and only on
	// a device that can draw it. The renders stay up everywhere else.
	const wake = new IntersectionObserver(async (entries) => {
		if (!entries.some((e) => e.isIntersecting)) return;
		wake.disconnect();
		try {
			const kit = await import("./stage.js");
			if (!kit.hasWebGL() || kit.lowPowerDevice()) return;
			stage = await kit.createStage(canvas, { reducedMotion: reduced });
			canvas.addEventListener("click", () => {
				if (stage.spin()) speak(picked);
			});
			stand(fileOf(picked));
		} catch {
			stage = null;
		}
	}, { rootMargin: "600px 0px" });
	wake.observe(stageEl);
}
