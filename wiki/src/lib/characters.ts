// Every named character in the campaign: who they are, where their picture and 3D model live,
// which names they speak under in the subtitles (Updated/*.cfg) and which rows of the mission
// files (robots.json) are them. Character pages live at content/docs/characters/<id>.mdx,
// except the Reapers, who are robots and live at content/docs/robots/reapers/<id>.mdx.
// The infobox, the appearances table, the lines list, the cast rows on episode pages and the
// navbox all read from here, so a new character needs one entry here and one page.

export type Group = "red" | "reapers" | "villains" | "allies";

export type Character = {
	id: string;
	name: string;
	group: Group;
	/** The TF2 class, for robots and mercs. */
	cls?: string;
	/** Whose side they are on, as shown in the infobox. */
	side: string;
	/** One short line for cards and the cast row. */
	blurb: string;
	/** Portrait on ma.titan.tf (480x640, see Sources for where each came from). */
	img: string;
	/** Small square face for the cast row and cards, when one exists. */
	face?: string;
	/** 3D model on ma.titan.tf; the portrait shows until it stands. */
	model?: string;
	/** Speaks in the giant robot voice when clicked. */
	giant?: boolean;
	/** A person, not a robot: the 3D model stays silent when clicked. */
	human?: boolean;
	/** Names this character speaks under in the subtitles; a list of episodes limits a name to those maps. */
	speakers?: [name: string, eps?: string[]][];
	/** Pattern over the mission files' robot names that are this character. */
	robots?: string;
	/** Episodes where this character is the boss or a fight, with a short label. */
	fights?: Record<string, string>;
	/** Extra infobox rows, after the automatic ones. */
	facts?: [string, string][];
	quote?: string;
};

const R = "/img/reapers";

export const CHARACTERS: Character[] = [
	// The RED team
	{ id: "scout", name: "Scout", group: "red", cls: "Scout", side: "RED team", blurb: "Fast, loud, and the first to spot trouble.", img: "/img/chars/red-scout.webp", face: "/img/class-scout.webp", model: "/models/red-scout.glb", human: true, speakers: [["Scout"]] },
	{ id: "soldier", name: "Soldier", group: "red", cls: "Soldier", side: "RED team", blurb: "A true patriot with parachutes for everyone.", img: "/img/chars/red-soldier.webp", face: "/img/class-soldier.webp", model: "/models/red-soldier.glb", human: true, speakers: [["Soldier"]] },
	{ id: "pyro", name: "Pyro", group: "red", cls: "Pyro", side: "RED team", blurb: "Answers everyone in mumbles.", img: "/img/chars/red-pyro.webp", face: "/img/class-pyro.webp", model: "/models/red-pyro.glb", human: true, speakers: [["Pyro"]] },
	{ id: "demoman", name: "Demoman", group: "red", cls: "Demoman", side: "RED team", blurb: "No door is too strong for his bombs.", img: "/img/chars/red-demoman.webp", face: "/img/class-demoman.webp", model: "/models/red-demoman.glb", human: true, speakers: [["Demoman"]] },
	{ id: "heavy", name: "Heavy", group: "red", cls: "Heavy", side: "RED team", blurb: "The real Heavy, whatever Spencer says.", img: "/img/chars/red-heavy.webp", face: "/img/class-heavy.webp", model: "/models/red-heavy.glb", human: true, speakers: [["Heavy"]] },
	{ id: "engineer", name: "Engineer", group: "red", cls: "Engineer", side: "RED team", blurb: "Wires the train, hacks the gate, drives the bumper cars.", img: "/img/chars/red-engineer.webp", face: "/img/class-engineer.webp", model: "/models/red-engineer.glb", human: true, speakers: [["Engineer"]] },
	{ id: "medic", name: "Medic", group: "red", cls: "Medic", side: "RED team", blurb: "Patches everyone up after every crash.", img: "/img/chars/red-medic.webp", face: "/img/class-medic.webp", model: "/models/red-medic.glb", human: true, speakers: [["Medic"]] },
	{ id: "sniper", name: "Sniper", group: "red", cls: "Sniper", side: "RED team", blurb: "Knows where the batteries are.", img: "/img/chars/red-sniper.webp", face: "/img/class-sniper.webp", model: "/models/red-sniper.glb", human: true, speakers: [["Sniper"]] },
	{ id: "spy", name: "Spy", group: "red", cls: "Spy", side: "RED team", blurb: "Knows every secret way out, and smells a trap before anyone else.", img: "/img/chars/red-spy.webp", face: "/img/class-spy.webp", model: "/models/red-spy.glb", human: true, speakers: [["Spy"]] },

	// The Reapers, in the order you meet them
	{
		id: "cymanic", name: "Cymanic", group: "reapers", cls: "Soldier", side: "Gray Mann's Reapers", blurb: "The Reaper Soldier, the first Reaper you meet.",
		img: `${R}/cymanic.webp`, model: "/models/cymanic.glb", giant: true,
		speakers: [["Cymanic"], ["Robot Soldier", ["ep4"]]], robots: "^Cymanic( Clone)?$",
		fights: { ep4: "Boss, four forms" }, facts: [["Health", "100,000 to 150,000 per form"]],
		quote: "My name is Cymanic, and I will destroy you all!",
	},
	{
		id: "jakete", name: "Jakete", group: "reapers", cls: "Scout", side: "Gray Mann's Reapers", blurb: "The Reaper Scout. Switches off the elevator.",
		img: `${R}/jakete.webp`, face: "/img/face/jakete.webp", model: "/models/jakete.glb", giant: true,
		speakers: [["Jakete"]], robots: "^Jakete( Clone)?$",
		fights: { ep4: "Boss, four forms" }, facts: [["Health", "120,000 to 160,000 per form"]],
		quote: "I am Jakete, a member of Reaper. And I will be the one to stop you!",
	},
	{
		id: "bannai", name: "Bannai", group: "reapers", cls: "Demoman", side: "Gray Mann's Reapers", blurb: "The Reaper Demoman, the samurai.",
		img: `${R}/bannai.webp`, face: "/img/face/bannai.webp", model: "/models/bannai.glb", giant: true,
		speakers: [["Bannai"]], robots: "^Bannai( Clone)?$",
		fights: { ep6: "Boss, four forms" }, facts: [["Health", "400,000 to 2,100,000 per form"]],
		quote: "Hahahaha! Come on, humans! Let's have some fun!",
	},
	{
		id: "duvada", name: "Duvada", group: "reapers", cls: "Sniper", side: "Gray Mann's Reapers", blurb: "The Reaper Sniper, with his pets and his jars.",
		img: `${R}/duvada.webp`, face: "/img/face/duvada.webp", model: "/models/duvada.glb", giant: true,
		speakers: [["Duvada"]], robots: "^Duvada( Clone)?$",
		fights: { ep7: "Boss, four forms" }, facts: [["Health", "80,000 to 120,000 per form"]],
		quote: "Have fun with my pets, AND my jars of piss!",
	},
	{
		id: "spencer", name: "Spencer", group: "reapers", cls: "Heavy", side: "Gray Mann's Reapers", blurb: "The Reaper Heavy, who says he is the real Heavy.",
		img: `${R}/spencer.webp`, face: "/img/face/spencer.webp", model: "/models/spencer.glb", giant: true,
		speakers: [["Spencer"]], robots: "^Spencer( Clone)?$",
		fights: { ep8: "Boss of wave 10" }, facts: [["Health", "8 to 11 million per form"]],
		quote: "Shut up, fake Heavy! I am the real Heavy!",
	},
	{
		id: "krizauba", name: "KrizaUba", group: "reapers", cls: "Medic", side: "Gray Mann's Reapers", blurb: "The Reaper Medic, out for revenge for Spencer.",
		img: `${R}/krizauba.webp`, face: "/img/face/krizauba.webp", model: "/models/krizauba.glb", giant: true,
		speakers: [["KrizaUba"]], robots: "^KrizaUba( Clone)?$",
		fights: { ep10: "Boss, four forms" }, facts: [["Health", "200,000 to 300,000 per form"]],
		quote: "You killed Spencer, my best friend. You will pay for that!",
	},
	{
		id: "metalgen", name: "Metalgen", group: "reapers", cls: "Spy", side: "Gray Mann's Reapers", blurb: "The Reaper Spy, the mind behind the robots and the thief of RED's money.",
		img: `${R}/metalgen.webp`, face: "/img/face/metalgen.webp", model: "/models/metalgen.glb", giant: true,
		speakers: [["Metalgen"], ["Robot Spy", ["ep6", "ep10"]], ["Unknown Voice", ["ep6"]]], robots: "^Metalgen( Clone)?$",
		fights: { ep12: "Boss, four forms" }, facts: [["Health", "300,000 to 500,000 per form"]],
		quote: "WHAT? How is this possible? I was sure I killed you all!",
	},
	{
		id: "tinke", name: "Tinke", group: "reapers", cls: "Engineer", side: "Gray Mann's Reapers", blurb: "The Reaper Engineer. There are two of him.",
		img: `${R}/tinke.webp`, model: "/models/tinke.glb", giant: true,
		speakers: [["Tinke"]], robots: "^Tinke( Clone| Soldier)?$",
		fights: { ep11: "Boss, four phases" }, facts: [["Health", "200,000"]],
		quote: "Noobs! You will never get past me!",
	},
	{
		id: "maha", name: "Maha", group: "reapers", cls: "Pyro", side: "Gray Mann's Reapers", blurb: "The Reaper Pyro, waiting at the bridge.",
		img: `${R}/maha.webp`, face: "/img/face/maha.webp", model: "/models/maha.glb", giant: true,
		speakers: [["Maha"]], robots: "^Maha( Clone)?$",
		fights: { ep13: "Boss, four forms" }, facts: [["Health", "450,000 to 550,000 per form"]],
		quote: "Maaaahaaaa!",
	},

	// Other villains
	{
		id: "gray-mann", name: "Gray Mann", group: "villains", side: "Himself", blurb: "The man behind every robot in the campaign.",
		img: `${R}/graymann.webp`, face: "/img/face/graymann.webp", model: "/models/graymann.glb",
		speakers: [["Gray"]],
		fights: { ep16b: "Final boss, behind glass" }, facts: [["Robot", "No, a man in a suit"], ["Glass", "8 panes"]],
		quote: "I will even add a 10th class to the game! Still not interested?",
	},
	{
		id: "merasmus", name: "Merasmus", group: "villains", side: "The underworld", blurb: "The wizard of the underworld, short one spellbook.",
		img: "/img/chars/merasmus.webp", face: "/img/face/merasmus.webp", model: "/models/merasmus.glb", human: true,
		speakers: [["Merasmus"]],
		quote: "It's not even Halloween! Wait... is it?",
	},
	{
		id: "keeper", name: "Keeper", group: "villains", cls: "Pyro", side: "The underworld", blurb: "The gatekeeper of the afterlife.",
		img: `${R}/keeper.webp`, model: "/models/keeper.glb", giant: true,
		robots: "^Keeper$",
		fights: { ep10b: "Trial 6 boss" }, facts: [["Health", "60,000 (mission file)"], ["Weapon", "Sharpened Volcano Fragment"]],
	},

	// Allies and others
	{
		id: "rebel-robot-soldier", name: "Rebel Robot Soldier", group: "allies", cls: "Soldier", side: "The rebel robots", blurb: "Leader of the three rebel robots in Mann City.",
		img: "/img/mvm/soldier.webp", model: "/models/robots/soldier.glb",
		speakers: [["Robot Soldier", ["ep14", "ep15"]]],
	},
	{
		id: "rebel-robot-sniper", name: "Rebel Robot Sniper", group: "allies", cls: "Sniper", side: "The rebel robots", blurb: "The rebels' lookout, who explains the Gray Arena.",
		img: "/img/mvm/sniper.webp", model: "/models/robots/sniper.glb",
		speakers: [["Robot Sniper"]],
		quote: "HOLY CRAP! TANKS! I SEE TANKS!",
	},
	{
		id: "rebel-robot-scout", name: "Rebel Robot Scout", group: "allies", cls: "Scout", side: "The rebel robots", blurb: "Stole the robots' information on how to open the gate to Zone B.",
		img: "/img/mvm/scout.webp", model: "/models/robots/scout.glb",
		speakers: [["Robot Scout"]],
	},
	{
		id: "blu-spy", name: "BLU Spy", group: "allies", cls: "Spy", side: "BLU team", blurb: "Begs RED for help aboard Gray's battleship.",
		img: "/img/chars/blu-spy.webp", model: "/models/blu-spy.glb", human: true,
		speakers: [["BLU Spy"]],
		quote: "No, I am not a Robot Spy! Please, we must work together!",
	},
	{
		id: "announcer", name: "The Announcer", group: "allies", side: "The Gray Arena", blurb: "Calls the fight in the Gray Arena.",
		img: "/img/mvm/mvm.webp",
		speakers: [["Announcer"]],
		quote: "Because... we have HUMANS! That's right, it's robots versus humans!",
	},
];

export const GROUPS: [Group, string][] = [
	["red", "The RED team"],
	["reapers", "The Reapers"],
	["villains", "Gray Mann and the underworld"],
	["allies", "Allies and others"],
];

export const byId = (id: string) => CHARACTERS.find((c) => c.id === id);
/** The Reapers are robots, so their pages sit under Robots; everyone else is under Characters. */
export const charUrl = (id: string) => (byId(id)?.group === "reapers" ? `/robots/reapers/${id}` : `/characters/${id}`);
/** Where a group's list lives: the Reapers have their own page under Robots. */
export const groupUrl = (g: Group) => (g === "reapers" ? "/robots/reapers" : `/characters#${g}`);
