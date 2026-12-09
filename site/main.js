// Machine Attacks landing page. Every line below is quoted from the repo's
// Original/ and Updated/ subtitle files; the map file is named next to it.

const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* Hero: the opening of Episode 1, as the rewritten subtitles show it. */
const opening = [
	"Sniper: Hang on, mate... What's going on? Why are there robots here?",
	"Soldier: No idea, but we must defend our base now!",
	"Spy: Too late, I'm afraid. The robots have already taken BLU's base.",
	"Engineer: Reckon we oughta team up with BLU to take these robots down.",
	"Heavy: So what now? We kill all robots? Sasha is ready.",
	"Spy: I have found a secret way out of here. Follow me, I will lead the way.",
	"Scout: Oh yeah! Watch me kick some scrap metal ass, right now!",
];
const gameText = document.querySelector("[data-game-text]");
if (gameText) {
	let i = 0;
	gameText.textContent = opening[0];
	if (!reduce) {
		setInterval(() => {
			gameText.classList.add("is-out");
			setTimeout(() => {
				i = (i + 1) % opening.length;
				gameText.textContent = opening[i];
				gameText.classList.remove("is-out");
			}, 450);
		}, 4200);
	}
}

/* Before and after: real pairs, Original/ on the left, Updated/ on the right. */
const pairs = [
	["mvm_ma_ep1_3_1", "Engineer: Maybe,We should join blue team to defeat robots", "Engineer: Reckon we oughta team up with BLU to take these robots down."],
	["mvm_ma_ep1_3_1", "Heavy: Let me open the door!!Jezz The door is too strong!", "Heavy: Heavy will open door himself! ...Door is too strong!"],
	["mvm_ma_ep8_3", "Spy: Umm......Wait!..I have Idea ! Uses my sapper to saps that thing", "Spy: Hmm... Wait. I have an idea. My sapper can sap their anti-hacking system."],
	["mvm_ma_ep8_3", "Heavy: No,You are lost, I am the Real Heavy", "Heavy: No. You lost. Heavy is real Heavy. Now, sandvich."],
	["mvm_ma_ep10_3", "Spy: Becareful Everyone! , It's a trap! Don't trust him, He's Robot Spy!", "Spy: Careful, gentlemen. It is a trap. Do not trust him, he is a Robot Spy."],
	["mvm_ma_ep10b_4_tera", "Soldier: HELLO AGAIN, MERASMUS!", "Soldier: MERASMUS! HELLO AGAIN, ROOMMATE!"],
	["mvm_ma_ep12b1_3", "Gray : Some robots are betrayer, We need to destroy them at Mann City", "Gray: Some of our robots have betrayed us. We must destroy them at Mann City."],
	["mvm_ma_ep13_3", "Scout : Why this area is fulfilled dust so much!", "Scout: Why's there so much dust around here?"],
	["mvm_ma_ep16b_3", "Gray : Don't you just give up? My robots won't give up too, BUFF!!", "Gray: Why don't you just give up? My robots never will. BUFF!"],
];
const desk = document.querySelector("[data-desk]");
if (desk) {
	const line = desk.querySelector("[data-line]");
	const tag = desk.querySelector("[data-tag]");
	const count = desk.querySelector("[data-count]");
	const modes = desk.querySelectorAll("[data-mode]");
	let idx = 0;
	let mode = "updated";
	const paint = () => {
		const [map, before, after] = pairs[idx];
		line.classList.add("is-out");
		setTimeout(
			() => {
				line.textContent = mode === "original" ? before : after;
				tag.textContent = `${map} · ${mode === "original" ? "as the map ships it" : "rewritten"}`;
				line.classList.remove("is-out");
			},
			reduce ? 0 : 180,
		);
		count.textContent = `${idx + 1} of ${pairs.length}`;
		for (const b of modes) b.setAttribute("aria-pressed", String(b.dataset.mode === mode));
	};
	for (const b of modes)
		b.addEventListener("click", () => {
			mode = b.dataset.mode;
			paint();
		});
	desk.querySelector("[data-prev]").addEventListener("click", () => {
		idx = (idx - 1 + pairs.length) % pairs.length;
		paint();
	});
	desk.querySelector("[data-next]").addEventListener("click", () => {
		idx = (idx + 1) % pairs.length;
		paint();
	});
	paint();
}

/* Voices: STYLE.md's voice and character notes, with a real line per class. */
const voices = {
	scout: { team: "#d6493d", name: "Scout", sound: "Fast, cocky, a bit rude.", who: "From Boston, the youngest of eight brothers. Brags, talks over people, needs to be the best.", line: "Scout: Hey, look at the train! We can use it to bust outta here!", map: "mvm_ma_ep2_3_1" },
	soldier: { team: "#c0533a", name: "Soldier", sound: "Loud orders, proud, sure of himself even when he is wrong.", who: "A self-made patriot who was never actually in the army. Merasmus is his roommate.", line: "Soldier: MERASMUS! HELLO AGAIN, ROOMMATE!", map: "mvm_ma_ep10b_4_tera" },
	pyro: { team: "#e0702f", name: "Pyro", sound: "Muffled noises only.", who: "Nobody knows who is under the mask. Gentle and childlike, gleeful in a fight.", line: "Pyro: Mmmhm! Mhomhomho!", map: "mvm_ma_ep13_3" },
	demoman: { team: "#b8462f", name: "Demoman", sound: "Scottish, rowdy. One touch of lads, aye or och per line at most.", who: "Tavish DeGroot from Ullapool. Explosives run in his family.", line: "Demoman: Och, what are these robots? They're very strong!", map: "mvm_ma_ep13_3" },
	heavy: { team: "#a8443c", name: "Heavy", sound: "Short, blunt, drops little words.", who: "Softer-spoken and smarter than he looks. Loves his minigun Sasha and his sandvich.", line: "Heavy: No. You lost. Heavy is real Heavy. Now, sandvich.", map: "mvm_ma_ep8_3" },
	engineer: { team: "#c98a2a", name: "Engineer", sound: "Easy-going Texan, practical.", who: "Dell Conagher, a soft-spoken problem solver. Fixes things first, panics never.", line: "Engineer: Not quite, partner. This here's Mann City Zone C.", map: "mvm_ma_ep14_3_fix3" },
	medic: { team: "#3f8f7a", name: "Medic", sound: "Calm and a bit unhinged, German.", who: "Enjoys his experiments a little too much. Keeps doves. Heavy's closest friend.", line: "Medic: Schnell! Shoot the glass at Gray Mann!", map: "mvm_ma_ep16b_3" },
	sniper: { team: "#7c8a3a", name: "Sniper", sound: "Dry Australian.", who: "An Australian bushman who calls himself a professional. Dry, patient, a loner.", line: "Sniper: What is this place, mate? Wrecked vehicles everywhere.", map: "mvm_ma_ep7_3" },
	spy: { team: "#4f6fb0", name: "Spy", sound: "Cool, smug, polished. Full sentences, never shouts.", who: "French, impeccably polite and quietly superior. Never panics in public.", line: "Spy: Careful, gentlemen. It is a trap. Do not trust him, he is a Robot Spy.", map: "mvm_ma_ep10_3" },
	gray: { team: "#5d6677", name: "Gray Mann", sound: "Calm, superior, threatening.", who: "The third Mann brother, who built the robot army to take Mann Co. Polite, patient and completely ruthless.", line: "Gray: Hahahaha... Now despair. I am sending all of my giant robots after you.", map: "mvm_ma_ep8_3" },
	merasmus: { team: "#3f8a4a", name: "Merasmus", sound: "Theatrical, self-important, a bit pathetic.", who: "A wizard who can never quite win, and Soldier's long-suffering roommate.", line: "Merasmus: Oh, I almost forgot. Do bring back my spellbook, okay?", map: "mvm_ma_ep10b_4_tera" },
};
const chips = document.querySelector("[data-chips]");
const card = document.querySelector("[data-voice-card]");
if (chips && card) {
	const set = (key) => {
		const v = voices[key];
		card.style.setProperty("--team", v.team);
		card.querySelector("[data-v-name]").textContent = v.name;
		card.querySelector("[data-v-sound]").textContent = v.sound;
		card.querySelector("[data-v-who]").textContent = v.who;
		card.querySelector("[data-v-line]").textContent = v.line;
		card.querySelector("[data-v-map]").textContent = `From ${v.map}`;
		for (const b of chips.querySelectorAll("button")) {
			const on = b.dataset.voice === key;
			b.setAttribute("aria-selected", String(on));
			b.tabIndex = on ? 0 : -1;
			if (on) b.style.setProperty("--team", v.team);
		}
	};
	const buttons = [...chips.querySelectorAll("button")];
	for (const b of buttons) {
		b.addEventListener("click", () => set(b.dataset.voice));
		b.addEventListener("keydown", (e) => {
			const i = buttons.indexOf(b);
			let n = -1;
			if (e.key === "ArrowRight") n = (i + 1) % buttons.length;
			if (e.key === "ArrowLeft") n = (i - 1 + buttons.length) % buttons.length;
			if (n > -1) {
				e.preventDefault();
				buttons[n].focus();
				set(buttons[n].dataset.voice);
			}
		});
	}
	set("heavy");
}

/* Reveal sections as they scroll in. */
const items = document.querySelectorAll(".reveal");
if (!reduce && "IntersectionObserver" in window) {
	const io = new IntersectionObserver(
		(entries) => {
			for (const e of entries)
				if (e.isIntersecting) {
					e.target.classList.add("in");
					io.unobserve(e.target);
				}
		},
		{ rootMargin: "0px 0px -8% 0px" },
	);
	for (const el of items) io.observe(el);
} else {
	for (const el of items) el.classList.add("in");
}
