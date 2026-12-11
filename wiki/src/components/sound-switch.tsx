"use client";

import { useEffect, useRef } from "react";

// The landing page's sound switch (ma.titan.tf/sound.js), so the landing and the wiki share one
// switch and one volume. It is off on every page load. The wiki plays no music: only the robots speak.

const SOUND_URL = "/sound.js";

export function SoundSwitch() {
	const button = useRef<HTMLButtonElement>(null);

	useEffect(() => {
		let on = true;
		import(/* webpackIgnore: true */ /* turbopackIgnore: true */ SOUND_URL)
			.then((k: { soundSwitch(b: HTMLButtonElement): void }) => {
				if (on && button.current) k.soundSwitch(button.current);
			})
			.catch(() => {});
		return () => {
			on = false;
		};
	}, []);

	return (
		<button aria-pressed="false" className="ma-snd" ref={button} title="Sound: the robots' voices" type="button">
			<svg aria-hidden="true" height={20} viewBox="0 0 24 24" width={20}>
				<path className="snd-cone" d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
				<path className="snd-on" d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />
				<path className="snd-off" d="M16 9.5l5 5M21 9.5l-5 5" />
			</svg>
			<span className="snd-t">Sound</span>
		</button>
	);
}
