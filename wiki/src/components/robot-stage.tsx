"use client";

import { useEffect, useRef, useState } from "react";

import { ClassIcon } from "@/components/class-icon";

// The landing page's robot stage (ma.titan.tf/stage.js): the game's own robot
// models in BLU paint, on a turntable you can drag, with the robot's stand and a
// slow look around. The wiki loads it from the landing page, outside /wiki.
// With the sound switch on, a robot says one of its lines when picked or clicked.

type Stage = {
	load(url: string): Promise<boolean>;
	/** Answers whether it was a click rather than the end of a drag. */
	spin(): boolean;
	prefetch(url: string): Promise<unknown>;
	dispose(): void;
};
type Kit = {
	hasWebGL(): boolean;
	lowPowerDevice(): boolean;
	createStage(canvas: HTMLCanvasElement, options: { reducedMotion: boolean }): Promise<Stage>;
	say(cls: string, giant: boolean): void;
};

const STAGE_URL = "/stage.js";
let kit: Promise<Kit | null> | null = null;
function loadKit() {
	kit ??= import(/* webpackIgnore: true */ /* turbopackIgnore: true */ STAGE_URL)
		.then((k: Kit) => (k.hasWebGL() && !k.lowPowerDevice() ? k : null))
		.catch(() => null);
	return kit;
}

/** The robot says one of its lines, when the sound switch is on. */
function speak(cls: string | undefined, giant: boolean) {
	if (cls) void loadKit().then((k) => k?.say(cls, giant));
}

// A browser draws only so many WebGL canvases at once. Pages with many robots
// keep the few nearest the screen up and put the rest away until they come back.
const MAX_LIVE = 5;
type Live = { near: boolean; seenAt: number; sleep(): void };
const live = new Set<Live>();
function makeRoom() {
	while (live.size >= MAX_LIVE) {
		const away = [...live].filter((l) => !l.near).sort((a, b) => a.seenAt - b.seenAt)[0];
		if (!away) return;
		live.delete(away);
		away.sleep();
	}
}

/** Puts a stage on the canvas while the box is near the screen. Answers the stage, or null.
 * broken: the 3D code did not arrive or could not start, so the pictures or the plain list stay. */
function useStage(box: React.RefObject<HTMLElement | null>) {
	const [stage, setStage] = useState<Stage | null>(null);
	const [canvasKey, setCanvasKey] = useState(0);
	const [broken, setBroken] = useState(false);
	const canvas = useRef<HTMLCanvasElement | null>(null);

	useEffect(() => {
		const el = box.current;
		if (!el) return;
		const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
		let current: Stage | null = null;
		let waking = false;
		let gone = false;
		const me: Live = {
			near: false,
			seenAt: 0,
			sleep() {
				current?.dispose();
				current = null;
				setStage(null);
				// A canvas that gave its context back cannot get a new one: draw a fresh canvas next time.
				setCanvasKey((k) => k + 1);
			},
		};
		const wake = async () => {
			if (current || waking) return;
			waking = true;
			const k = await loadKit();
			// Let React put the fresh canvas in after a sleep.
			await new Promise((r) => requestAnimationFrame(r));
			if (!k || gone || !me.near || !canvas.current) {
				waking = false;
				return;
			}
			makeRoom();
			try {
				current = await k.createStage(canvas.current, { reducedMotion: reduced });
				live.add(me);
				if (gone) me.sleep();
				else setStage(current);
			} catch {
				current = null;
				if (!gone) setBroken(true);
			}
			waking = false;
		};
		const watch = new IntersectionObserver(
			(entries) => {
				me.near = Boolean(entries.at(-1)?.isIntersecting);
				if (me.near) {
					me.seenAt = performance.now();
					void wake();
				}
			},
			{ rootMargin: "400px 0px" },
		);
		watch.observe(el);
		return () => {
			gone = true;
			watch.disconnect();
			live.delete(me);
			current?.dispose();
			current = null;
		};
	}, [box]);

	return { stage, canvas, canvasKey, broken };
}

/** One robot model in a portrait box. The rendered portrait shows until the model stands. */
export function RobotModel({
	model,
	poster,
	alt,
	cls,
	giant = false,
}: {
	model: string;
	poster: string;
	alt: string;
	cls?: string;
	giant?: boolean;
}) {
	const box = useRef<HTMLDivElement>(null);
	const { stage, canvas, canvasKey } = useStage(box);
	const [ready, setReady] = useState(false);

	useEffect(() => {
		setReady(false);
		if (!stage) return;
		let on = true;
		stage.load(model).then(
			(ok) => on && ok && setReady(true),
			() => {},
		);
		return () => {
			on = false;
		};
	}, [stage, model]);

	return (
		<div className="ma-model ma-robot-img not-prose" data-ready={ready || undefined} ref={box}>
			<img alt={alt} height={240} loading="lazy" src={poster} width={180} />
			<canvas
				aria-label={`${alt} in 3D. Drag to turn, click to spin.`}
				key={canvasKey}
				onClick={() => {
					if (stage?.spin()) speak(cls, giant);
				}}
				ref={canvas}
				role="img"
			/>
		</div>
	);
}

export type DeckRobot = { name: string; cls: string; giant: boolean; model: string; hp?: string; eps?: string };

const fmt = (r: DeckRobot) => [r.giant ? `Giant ${r.cls}` : r.cls, r.hp ? `${r.hp} HP` : null].filter(Boolean).join(", ");

/** A stage with a list of robots beside it: pick one and it stands on the stage. */
export function RobotDeckClient({ robots, label }: { robots: DeckRobot[]; label: string }) {
	const box = useRef<HTMLDivElement>(null);
	const { stage, canvas, canvasKey, broken } = useStage(box);
	const [pick, setPick] = useState(0);
	const [shown, setShown] = useState(-1);
	const [supported, setSupported] = useState<boolean | null>(null);
	const can3d = broken ? false : supported;
	// How the picked robot's model is doing, for the word on the stage while it is not up.
	const [wait, setWait] = useState<"slow" | "failed" | null>(null);
	const [tries, setTries] = useState(0);
	const robot = robots[pick];

	// Back or a reload brings the last picked robot of this list back.
	const keptAs = `ma-deck ${label} ${robots.length}`;
	const first = useRef(true);
	useEffect(() => {
		try {
			const key = `${location.pathname} ${keptAs}`;
			if (first.current) {
				first.current = false;
				const kept = Number(sessionStorage.getItem(key));
				if (Number.isInteger(kept) && kept > 0 && kept < robots.length) setPick(kept);
				return;
			}
			sessionStorage.setItem(key, String(pick));
		} catch {}
	}, [pick, keptAs, robots.length]);

	useEffect(() => {
		let on = true;
		loadKit().then((k) => on && setSupported(Boolean(k)));
		return () => {
			on = false;
		};
	}, []);

	useEffect(() => {
		if (!stage) {
			setShown(-1);
			return;
		}
		let on = true;
		setWait(null);
		// A model that is there at once needs no word.
		const slow = setTimeout(() => setWait("slow"), 1200);
		const again = () => setTries((n) => n + 1);
		stage.load(robot.model).then(
			(ok) => {
				if (!on || !ok) return;
				clearTimeout(slow);
				setWait(null);
				setShown(pick);
			},
			() => {
				if (!on) return;
				clearTimeout(slow);
				setWait("failed");
				// Back online: try once more without a click.
				addEventListener("online", again, { once: true });
			},
		);
		// The robot after this one is a likely next pick.
		const next = robots[pick + 1];
		if (next) void stage.prefetch(next.model);
		return () => {
			on = false;
			clearTimeout(slow);
			removeEventListener("online", again);
		};
	}, [stage, robot, pick, robots, tries]);

	const single = robots.length === 1;
	let lastCls = "";
	const mixed = new Set(robots.map((r) => r.cls)).size > 1;

	return (
		<section aria-label={label} className="ma-deck not-prose" data-3d={can3d === false ? "off" : undefined} data-single={single || undefined} ref={box}>
			{can3d === false ? null : (
				<div className="ma-deck-stage" data-ready={shown === pick || undefined}>
					<canvas
						aria-label={`${robot.name} in 3D. Drag to turn, click to spin.`}
						key={canvasKey}
						onClick={() => {
							if (stage?.spin()) speak(robot.cls, robot.giant);
						}}
						ref={canvas}
						role="img"
					/>
					<div className="ma-deck-now" aria-live="polite">
						<b>
							<ClassIcon cls={robot.cls} />
							{robot.name}
						</b>
						<span>{fmt(robot)}</span>
					</div>
					{shown === pick || !wait ? null : (
						<div className="ma-deck-wait" role="status">
							<p>{wait === "slow" ? "Loading the 3D model" : "The 3D model did not load."}</p>
							{wait === "failed" ? (
								<button onClick={() => setTries((n) => n + 1)} type="button">
									Try again
								</button>
							) : null}
						</div>
					)}
				</div>
			)}
			{single && can3d !== false ? null : (
				<ul className="ma-deck-list">
					{robots.map((r, i) => {
						const head = mixed && r.cls !== lastCls ? r.cls : null;
						lastCls = r.cls;
						return (
							<li data-head={head ?? undefined} key={`${r.name}|${r.cls}|${r.giant}`}>
								<button
									aria-pressed={i === pick}
									disabled={can3d === false}
									onClick={() => {
										if (i !== pick) speak(r.cls, r.giant);
										setPick(i);
									}}
									onFocus={() => stage?.prefetch(r.model)}
									onPointerEnter={() => stage?.prefetch(r.model)}
									type="button"
								>
									<b>
										<ClassIcon cls={r.cls} />
										{r.name}
									</b>
									<span>
										{fmt(r)}
										{r.eps ? <em>{r.eps}</em> : null}
									</span>
								</button>
							</li>
						);
					})}
				</ul>
			)}
		</section>
	);
}
