"use client";

import { useEffect, useRef } from "react";

// The landing page's sound switch and volume slider (ma.titan.tf/sound.js), so the landing and
// the wiki share one switch and one volume. It is on unless turned off. The wiki plays no music:
// only the robots speak. The slider opens under the switch on hover, keyboard focus or a tap.

const SOUND_URL = "/sound.js";

type Sound = {
	soundSwitch(b: HTMLButtonElement): void;
	volumeSlider?(i: HTMLInputElement): void;
};

export function SoundSwitch() {
	const button = useRef<HTMLButtonElement>(null);
	const slider = useRef<HTMLInputElement>(null);

	useEffect(() => {
		let on = true;
		import(/* webpackIgnore: true */ /* turbopackIgnore: true */ SOUND_URL)
			.then((k: Sound) => {
				if (!on) return;
				if (button.current) k.soundSwitch(button.current);
				if (slider.current) k.volumeSlider?.(slider.current);
			})
			.catch(() => {});
		return () => {
			on = false;
		};
	}, []);

	return (
		<span className="snd-wrap ma-snd-wrap">
			<button
				aria-pressed="false"
				className="ma-snd"
				data-sound=""
				ref={button}
				title="Sound: the robots' voices"
				type="button"
			>
				<svg aria-hidden="true" height={20} viewBox="0 0 24 24" width={20}>
					<path className="snd-cone" d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
					<path className="snd-on" d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />
					<path className="snd-off" d="M16 9.5l5 5M21 9.5l-5 5" />
				</svg>
				<span className="snd-t">Sound</span>
			</button>
			<span className="ma-snd-pop">
				<span className="snd-vol ma-snd-vol">
					<input
						aria-label="Volume"
						data-volume=""
						defaultValue={40}
						max={100}
						min={0}
						ref={slider}
						step={1}
						type="range"
					/>
					<output data-volume-out="">40%</output>
				</span>
			</span>
		</span>
	);
}
