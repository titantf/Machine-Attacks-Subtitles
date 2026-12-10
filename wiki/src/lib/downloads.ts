// GameBanana downloads for every episode, checked against the GameBanana API on 11 Dec 2026.
// hamn's "New Version" remakes are the newest builds of the maps (harder, tested with one player).
// redmyclan's pages hold the original v3 maps that the walkthroughs were written from.
// There is no whole-campaign pack: each episode, or pair of episodes, has its own page.

export type MapFile = {
	/** What this file is, when one page holds more than one map. */
	label?: string;
	/** Archive name on GameBanana. */
	file: string;
	/** Size in MB, as GameBanana lists it. */
	mb: number;
	/** The map name to type after "map" in the console. */
	map: string;
};

export type EpisodeDownload = {
	/** hamn's GameBanana page id (gamebanana.com/mods/<id>). */
	hamn: number;
	files: MapFile[];
	/** redmyclan's original page id. */
	original: number;
	/** Shown under the files when a page needs a word of help. */
	note?: string;
};

export const gb = (id: number) => `https://gamebanana.com/mods/${id}`;

export const downloads: Record<string, EpisodeDownload> = {
	ep1: { hamn: 342972, original: 74434, files: [{ file: "ep1_v4.7z", mb: 20.7, map: "mvm_ma_ep1_3_v4" }] },
	ep2: { hamn: 343167, original: 74436, files: [{ file: "ep2_v4.7z", mb: 13.9, map: "mvm_ma_ep2_3_v4" }] },
	ep3: { hamn: 343361, original: 74379, files: [{ file: "ep3_v5_fix.7z", mb: 14.1, map: "mvm_ma_ep3_3_v5" }] },
	ep4: { hamn: 343799, original: 74380, files: [{ file: "ep4_v5.7z", mb: 26.6, map: "mvm_ma_ep4_3_v5" }] },
	ep5: { hamn: 347589, original: 74381, files: [{ file: "ep5_v7.7z", mb: 8.8, map: "mvm_ma_ep5_3_v7" }] },
	ep6: { hamn: 347590, original: 74382, files: [{ file: "ep6_v4.7z", mb: 13.5, map: "mvm_ma_ep6_3_v4" }] },
	ep7: { hamn: 347591, original: 74383, files: [{ file: "ep7_v3.zip", mb: 28.1, map: "mvm_ma_ep7_3_v3" }] },
	ep8: { hamn: 347592, original: 74384, files: [{ file: "ep8_v4.7z", mb: 11.7, map: "mvm_ma_ep8_3_v4" }] },
	ep9: { hamn: 347593, original: 74385, files: [{ file: "ep9_v4.7z", mb: 1.8, map: "mvm_ma_ep9_3_v4" }] },
	ep10: {
		hamn: 347594,
		original: 74373,
		files: [{ file: "ep10_v4.7z", mb: 15.5, map: "mvm_ma_ep10_3_v4" }],
		note: "Episode 10b is on the same page.",
	},
	ep10b: {
		hamn: 347594,
		original: 74373,
		files: [{ file: "ep10b_v3.7z", mb: 10.4, map: "mvm_ma_ep10b_3_v3" }],
		note: "It is the second file on the Episode 10 page.",
	},
	ep11: { hamn: 347595, original: 74374, files: [{ file: "ep11_v5.7z", mb: 65.7, map: "mvm_ma_ep11_3_v5" }] },
	ep12: {
		hamn: 347597,
		original: 74375,
		files: [{ file: "ep12_v6.7z", mb: 82.6, map: "mvm_ma_ep12_3_v6" }],
		note: "The three bumper car maps are on the same page.",
	},
	ep12b: {
		hamn: 347597,
		original: 74375,
		files: [
			{ label: "Part 1", file: "ep12b1_v3.7z", mb: 9.9, map: "mvm_ma_ep12b1_3_v3" },
			{ label: "Part 2", file: "ep12b2_v3.7z", mb: 14.9, map: "mvm_ma_ep12b2_3_v3" },
			{ label: "Part 3", file: "ep12b3_v3.7z", mb: 21.5, map: "mvm_ma_ep12b3_3_v3" },
		],
		note: "They are on the Episode 12 page, after the main map.",
	},
	ep13: { hamn: 347599, original: 74435, files: [{ file: "ep13_v3_fix.7z", mb: 101.3, map: "mvm_ma_ep13_3_v3" }] },
	ep14: { hamn: 347602, original: 74376, files: [{ file: "ep14_v5.7z", mb: 43.2, map: "mvm_ma_ep14_3_v5" }] },
	ep15: {
		hamn: 347603,
		original: 74377,
		files: [{ file: "ep15_v5a.7z", mb: 61.5, map: "mvm_ma_ep15_3_v5a" }],
		note: "Take ep15_v5a. It is the same map as ep15_v5 with smaller sound files (61.5 MB instead of 159.4 MB).",
	},
	ep16: {
		hamn: 375929,
		original: 74378,
		files: [{ file: "ep16_v4.7z", mb: 22.1, map: "mvm_ma_ep16_3_v4" }],
		note: "Episode 16b is on the same page.",
	},
	ep16b: {
		hamn: 375929,
		original: 74378,
		files: [{ file: "ep16b_v6_452a2.7z", mb: 88.9, map: "mvm_ma_ep16b_3_v6" }],
		note: "It is the second file on the Episode 16 page. Skip hamn's older \"Ep16b (Non Used)\" page.",
	},
};

/** Episode order and names for the full list. */
export const episodes: [slug: string, ep: string, title: string][] = [
	["ep1", "1", "Machine Attacks"],
	["ep2", "2", "Escape"],
	["ep3", "3", "To a New Place"],
	["ep4", "4", "Reaper"],
	["ep5", "5", "Into the Deep"],
	["ep6", "6", "The Mastermind"],
	["ep7", "7", "The Trial"],
	["ep8", "8", "The Waves"],
	["ep9", "9", "The Battle Ships"],
	["ep10", "10", "Death Ahead"],
	["ep10b", "10b", "Afterlife"],
	["ep11", "11", "We Are Back!"],
	["ep12", "12", "The Rebel Robot"],
	["ep12b", "12, parts 1 to 3", "Out by bumper car"],
	["ep13", "13", "Dust"],
	["ep14", "14", "Welcome to Mann City"],
	["ep15", "15", "The Way to the Main Base"],
	["ep16", "16", "Final Fight!"],
	["ep16b", "16b", "The Gray Arena"],
];

export const totalMb = Math.round(
	Object.values(downloads)
		.flatMap((d) => d.files)
		.reduce((sum, f) => sum + f.mb, 0),
);

export const hud = {
	enhanced: gb(425789),
	premium: gb(26837),
};
