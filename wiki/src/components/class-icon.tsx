// The TF2 class emblems from the game's scoreboard ("Leaderboard class <class>.png" on the
// official TF2 wiki), served by the landing page at /img/icon/<class>.webp. They sit before robot
// and character names across the wiki, the same as on the landing page.

const CLASSES = new Set(["scout", "soldier", "pyro", "demoman", "heavy", "engineer", "medic", "sniper", "spy"]);

// Portraits that show one robot of one class, by file name, for picture rows that only have a path
// and a label. The Titan and Tank pictures stay bare: Titans come in several classes and the Tank
// has none.
const PORTRAITS: Record<string, string> = {
	assasin: "Spy",
	bannai: "Demoman",
	blooddrinker: "Sniper",
	champion: "Heavy",
	cymanic: "Soldier",
	deadlychaos: "Demoman",
	duvada: "Sniper",
	giantsoldier: "Soldier",
	godblesser: "Medic",
	hellsucker: "Pyro",
	jakete: "Scout",
	keeper: "Pyro",
	krizauba: "Medic",
	latebackup: "Sniper",
	maha: "Pyro",
	metalgen: "Spy",
	nuclearmaster: "Soldier",
	slayer: "Scout",
	spencer: "Heavy",
	tankheavy: "Heavy",
	tinke: "Engineer",
};

/** The class a portrait path shows: /img/reapers/<id>.webp or /img/class-<class>.webp. */
export function portraitClass(src: string): string | undefined {
	const m = /\/(?:reapers\/|class-)([a-z]+)\.webp$/.exec(src);
	if (!m) return undefined;
	if (src.includes("/class-")) return m[1];
	return PORTRAITS[m[1]];
}

/** The class emblem, before a name. Decorative: the class is in the text nearby, and in the tooltip.
 * Lazy, because a page can hold hundreds and React asks for eager pictures ahead of the styles. */
export function ClassIcon({ cls }: { cls?: string }) {
	const key = cls?.toLowerCase();
	if (!key || !CLASSES.has(key)) return null;
	const name = key.charAt(0).toUpperCase() + key.slice(1);
	return <img alt="" className="ma-ci" decoding="async" height={64} loading="lazy" src={`/img/icon/${key}.webp`} title={name} width={64} />;
}
