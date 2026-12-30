// Sound for the landing and the wiki, behind one switch in the top bar. It is
// on by default, so the landing's music starts as soon as the page has loaded, or
// at the first click or key press where the browser blocks sound until then.
// Turning it off is kept for the next visit.
// On, the landing plays ROBOTS!, the Mann vs. Machine main menu song, and a
// robot says one of its own battle cries or evil laughs when you pick it or
// click it. Giants speak in the game's giant voice where their class has one.
// Every file comes out of TF2 (tf2_sound_misc and tf2_sound_vo_english).
// One volume, set with the slider that opens over the switch, scales the music
// and the voices. It starts low and is kept for the next visit.

const KEY = "ma-sound";
const VOLUME_KEY = "ma-volume";
const DEFAULT_VOLUME = 0.4;
const AUDIO = new URL("./audio/", import.meta.url);
const MUSIC_VOLUME = 0.35;
const DUCKED = 0.1;
const VOICE_VOLUME = 0.85;

// How many lines each class has in audio/voice/<voice>/<class>/<n>.mp3.
const LINES = {
	norm: { demoman: 12, engineer: 12, heavy: 10, medic: 11, pyro: 6, scout: 8, sniper: 9, soldier: 9, spy: 6 },
	mght: { demoman: 12, heavy: 10, pyro: 6, scout: 8, soldier: 9 },
};

let on = true;
try {
	on = localStorage.getItem(KEY) !== "off";
} catch {}
let vol = DEFAULT_VOLUME;
try {
	const saved = localStorage.getItem(VOLUME_KEY);
	if (saved !== null && saved !== "" && Number.isFinite(Number(saved))) vol = Math.min(1, Math.max(0, Number(saved)));
} catch {}
const listeners = new Set();
const buttons = new Set();
const sliders = new Set();

export function soundOn() {
	return on;
}

export function setSound(next) {
	on = Boolean(next);
	try {
		localStorage.setItem(KEY, on ? "on" : "off");
	} catch {}
	if (!on) voice?.pause();
	for (const b of buttons) b.setAttribute("aria-pressed", String(on));
	for (const fn of listeners) fn(on);
	syncMusic();
}

export function volume() {
	return vol;
}

/** Sets the volume, 0 to 1, for the music and the voices, and keeps it. */
export function setVolume(next) {
	vol = Math.min(1, Math.max(0, Number(next) || 0));
	try {
		localStorage.setItem(VOLUME_KEY, String(vol));
	} catch {}
	for (const s of sliders) syncSlider(s);
	if (voice) voice.volume = VOICE_VOLUME * vol;
	if (!music) return;
	if (!music.paused && !fading) {
		level = target();
		music.volume = level;
		return;
	}
	syncMusic();
}

export function onSound(fn) {
	listeners.add(fn);
	return () => listeners.delete(fn);
}

// Music: one track per page, looped, faded in and out, quiet while a robot talks.
let music = null;
let level = 0;
let fading = 0;

function target() {
	if (!on || !music || document.hidden) return 0;
	return (voice && !voice.paused ? DUCKED : MUSIC_VOLUME) * vol;
}

function fade() {
	if (fading) return;
	let last = performance.now();
	const step = (now) => {
		const goal = target();
		const delta = Math.min(0.1, (now - last) / 1000);
		last = now;
		// The frame's time can lie before the start time, so the step never goes backwards.
		level += Math.sign(goal - level) * Math.min(Math.abs(goal - level), Math.max(0, delta) * 0.6);
		level = Math.min(1, Math.max(0, level));
		music.volume = level;
		if (level === 0 && goal === 0) {
			music.pause();
			fading = 0;
			return;
		}
		if (level === goal) {
			fading = 0;
			return;
		}
		fading = requestAnimationFrame(step);
	};
	fading = requestAnimationFrame(step);
}

function syncMusic() {
	if (!music) return;
	if (target() > 0 && music.paused) {
		// Most browsers block sound until the visitor clicks, taps or presses a
		// key. When this first try is blocked, start at that first gesture.
		music.play().then(fade, waitForGesture);
		return;
	}
	fade();
}

let waiting = false;
function waitForGesture() {
	if (waiting) return;
	waiting = true;
	const events = ["pointerdown", "keydown", "touchend"];
	const go = (e) => {
		// A first press on the switch itself is someone turning the sound off:
		// leave it to the switch instead of starting the music under it.
		if (e.target instanceof Element && e.target.closest("[data-sound], .snd-wrap")) return;
		waiting = false;
		for (const type of events) removeEventListener(type, go, true);
		syncMusic();
	};
	for (const type of events) addEventListener(type, go, true);
}

/** Plays a looped track while the switch is on. The track is far larger than the
 * page, so it waits until the page itself has arrived. A click or key press
 * before that still starts it at once. */
export function playMusic(file) {
	if (music) return;
	music = new Audio(new URL(file, AUDIO));
	music.loop = true;
	music.preload = "none";
	music.volume = 0;
	document.addEventListener("visibilitychange", syncMusic);
	if (document.readyState === "complete") {
		syncMusic();
		return;
	}
	waitForGesture();
	addEventListener("load", syncMusic, { once: true });
}

// Voice lines: never the same line twice in a row, one robot at a time.
let voice = null;
let lastLine = "";

/** A robot of this class says one of its lines, when the switch is on. */
export function say(cls, giant) {
	if (!on) return;
	const name = String(cls ?? "").toLowerCase();
	const set = giant && LINES.mght[name] ? "mght" : LINES.norm[name] ? "norm" : null;
	if (!set) return;
	const count = LINES[set][name];
	let line;
	do line = `${set}/${name}/${1 + Math.floor(Math.random() * count)}`;
	while (count > 1 && line === lastLine);
	lastLine = line;
	voice?.pause();
	const next = new Audio(new URL(`voice/${line}.mp3`, AUDIO));
	next.volume = VOICE_VOLUME * vol;
	next.addEventListener("ended", () => music && fade());
	voice = next;
	next.play().then(() => music && fade(), () => {
		// A line that did not arrive is not a robot talking: the music goes back up.
		if (voice !== next) return;
		voice = null;
		if (music) fade();
	});
}

/** Makes a button the sound switch. */
export function soundSwitch(button) {
	if (buttons.has(button)) return;
	buttons.add(button);
	button.setAttribute("aria-pressed", String(on));
	button.addEventListener("click", () => setSound(!on));
	if (button.dataset.music) playMusic(button.dataset.music);
}

function syncSlider(input) {
	const pct = Math.round(vol * 100);
	input.value = String(pct);
	input.style.setProperty("--v", `${pct}%`);
	input.setAttribute("aria-valuetext", `${pct}%`);
	const out = input.closest(".snd-vol")?.querySelector("[data-volume-out]");
	if (out) out.textContent = `${pct}%`;
}

/** Makes a range input (0 to 100) the volume slider. Moving it up turns the sound on. */
export function volumeSlider(input) {
	if (sliders.has(input)) return;
	sliders.add(input);
	syncSlider(input);
	input.addEventListener("input", () => {
		setVolume(Number(input.value) / 100);
		if (!on && vol > 0) setSound(true);
	});
	// Touch screens have no hover: a tap on the switch also opens the slider,
	// and a tap anywhere else closes it.
	const wrap = input.closest(".snd-wrap");
	const button = wrap?.querySelector("[data-sound]");
	if (!wrap || !button) return;
	button.addEventListener("pointerup", (e) => {
		if (e.pointerType !== "mouse") wrap.classList.add("is-open");
	});
	addEventListener(
		"pointerdown",
		(e) => {
			if (!wrap.contains(e.target)) wrap.classList.remove("is-open");
		},
		true,
	);
	// Escape closes it too, so it does not stay over the search field on a phone.
	wrap.addEventListener("keydown", (e) => {
		if (e.key !== "Escape") return;
		wrap.classList.remove("is-open");
		document.activeElement?.blur();
	});
}

for (const b of document.querySelectorAll("[data-sound]")) soundSwitch(b);
for (const r of document.querySelectorAll("[data-volume]")) volumeSlider(r);
