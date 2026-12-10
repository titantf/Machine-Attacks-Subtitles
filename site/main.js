// Cycles real on-screen lines from the maps under the hero, like the game's own text.
// Stays on the first line when the reader prefers reduced motion.
(() => {
	const el = document.querySelector("[data-lines]");
	if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
	const lines = [
		"Sniper: Hang on, mate... What's going on? Why are there robots here?",
		"Demoman: Then let's blast the door down, lads! No door's too strong for my bombs!",
		"Robot Soldier: We call ourselves Reaper. And I am here to take you all down.",
		"Medic: Ja, I will heal everyone now! So much blood... wunderbar.",
		"Soldier: I have parachutes for everyone! Use them!",
		"Merasmus: It's not even Halloween! Wait... is it?",
		"Engineer: Reckon we take these bumper cars to Gray's main base.",
		"Heavy: Do not worry! We crushed over 9000 robots. Let us go!",
	];
	let i = 0;
	setInterval(() => {
		if (document.hidden) return;
		el.classList.add("out");
		setTimeout(() => {
			i = (i + 1) % lines.length;
			el.textContent = lines[i];
			el.classList.remove("out");
		}, 500);
	}, 5200);
})();
