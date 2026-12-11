// Pictures stay put: dragging one does not lift a ghost copy off the page
// (Firefox ignores the CSS rule for this, so it is stopped here too).
document.addEventListener("dragstart", (e) => {
	if (e.target instanceof Element && e.target.closest("img, picture")) e.preventDefault();
});

// Hero HUD: cycles real on-screen lines from the maps, with the episode and starting cash
// of the map each line comes from. Stays on the first line when the reader prefers reduced motion.
(() => {
	const hud = document.querySelector(".hud");
	const el = document.querySelector("[data-lines]");
	if (!hud || !el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
	const ep = hud.querySelector("[data-ep]");
	const cash = hud.querySelector("[data-cash]");
	const lines = [
		["1", "$2,000", "Sniper: Hang on, mate... What's going on? Why are there robots here?"],
		["1", "$2,000", "Demoman: Then let's blast the door down, lads! No door's too strong for my bombs!"],
		["4", "$2,500", "Robot Soldier: We call ourselves Reaper. And I am here to take you all down."],
		["5", "$3,000", "Medic: Ja, I will heal everyone now! So much blood... wunderbar."],
		["9", "$4,500", "Soldier: I have parachutes for everyone! Use them!"],
		["10b", "$4,000", "Merasmus: It's not even Halloween! Wait... is it?"],
		["12b1", "$3,000", "Engineer: Reckon we take these bumper cars to Gray's main base."],
		["14", "$5,000", "Heavy: Do not worry! We crushed over 9000 robots. Let us go!"],
	];
	let i = 0;
	setInterval(() => {
		if (document.hidden) return;
		hud.classList.add("out");
		setTimeout(() => {
			i = (i + 1) % lines.length;
			[ep.textContent, cash.textContent, el.textContent] = lines[i];
			hud.classList.remove("out");
		}, 500);
	}, 5200);
})();

// Class Enhance picker. Without JS every class shows as a list; with JS it becomes tabs.
(() => {
	const picker = document.querySelector("[data-picker]");
	if (!picker) return;
	const tabs = [...picker.querySelectorAll('[role="tab"]')];
	const show = (tab, focus) => {
		tabs.forEach((t) => {
			const on = t === tab;
			t.setAttribute("aria-selected", on);
			t.tabIndex = on ? 0 : -1;
			document.getElementById(t.getAttribute("aria-controls")).classList.toggle("on", on);
		});
		if (focus) tab.focus();
	};
	tabs.forEach((t, n) => {
		t.addEventListener("click", () => show(t));
		t.addEventListener("keydown", (e) => {
			const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
			if (step) {
				e.preventDefault();
				show(tabs[(n + step + tabs.length) % tabs.length], true);
			} else if (e.key === "Home" || e.key === "End") {
				e.preventDefault();
				show(tabs[e.key === "Home" ? 0 : tabs.length - 1], true);
			}
		});
	});
	picker.classList.add("js");
	show(tabs[0]);
})();
