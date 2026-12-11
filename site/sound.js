// Sound for the landing and the wiki, behind one switch in the top bar. It is
// off on every new visit and stays as set while you move between pages.
// On, the landing plays ROBOTS!, the Mann vs. Machine main menu song, and a
// robot says one of its own battle cries or evil laughs when you pick it or
// click it. Giants speak in the game's giant voice where their class has one.
// Every file comes out of TF2 (tf2_sound_misc and tf2_sound_vo_english).

const KEY = "ma-sound";
const AUDIO = new URL("./audio/", import.meta.url);
const MUSIC_VOLUME = 0.35;
const DUCKED = 0.1;
const VOICE_VOLUME = 0.85;

// How many lines each class has in audio/voice/<voice>/<class>/<n>.mp3.
const LINES = {
	norm: { demoman: 12, engineer: 12, heavy: 10, medic: 11, pyro: 6, scout: 8, sniper: 9, soldier: 9, spy: 6 },
	mght: { demoman: 12, heavy: 10, pyro: 6, scout: 8, soldier: 9 },
};

let on = false;
try {
	on = sessionStorage.getItem(KEY) === "on";
} catch {}
const listeners = new Set();
const buttons = new Set();

export function soundOn() {
	return on;
}

export function setSound(next) {
	on = Boolean(next);
	try {
		sessionStorage.setItem(KEY, on ? "on" : "off");
	} catch {}
	if (!on) voice?.pause();
	for (const b of buttons) b.setAttribute("aria-pressed", String(on));
	for (const fn of listeners) fn(on);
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
	return voice && !voice.paused ? DUCKED : MUSIC_VOLUME;
}

function fade() {
	if (fading) return;
	let last = performance.now();
	const step = (now) => {
		const goal = target();
		const delta = Math.min(0.1, (now - last) / 1000);
		last = now;
		level += Math.sign(goal - level) * Math.min(Math.abs(goal - level), delta * 0.6);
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
		// A browser lets a page start sound only after a click or key press.
		// When the switch was left on from an earlier page, wait for one.
		music.play().then(fade, waitForGesture);
		return;
	}
	fade();
}

let waiting = false;
function waitForGesture() {
	if (waiting) return;
	waiting = true;
	const go = () => {
		waiting = false;
		removeEventListener("pointerdown", go, true);
		removeEventListener("keydown", go, true);
		syncMusic();
	};
	addEventListener("pointerdown", go, true);
	addEventListener("keydown", go, true);
}

/** Plays a looped track while the switch is on. */
export function playMusic(file) {
	if (music) return;
	music = new Audio(new URL(file, AUDIO));
	music.loop = true;
	music.preload = "none";
	music.volume = 0;
	document.addEventListener("visibilitychange", syncMusic);
	syncMusic();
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
	next.volume = VOICE_VOLUME;
	next.addEventListener("ended", () => music && fade());
	voice = next;
	next.play().then(() => music && fade(), () => {});
}

/** Makes a button the sound switch. */
export function soundSwitch(button) {
	if (buttons.has(button)) return;
	buttons.add(button);
	button.setAttribute("aria-pressed", String(on));
	button.addEventListener("click", () => setSound(!on));
	if (button.dataset.music) playMusic(button.dataset.music);
}

for (const b of document.querySelectorAll("[data-sound]")) soundSwitch(b);
