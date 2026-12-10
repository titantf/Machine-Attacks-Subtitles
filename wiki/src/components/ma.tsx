import type { ReactNode } from "react";

// Pictures come from the landing page next door (ma.titan.tf/img), so they are
// plain <img> tags with root paths, outside the /wiki base path.

// What each episode's art shows, in the same words as the landing page's story.
const ART_ALT: Record<string, string> = {
	ep1: "A RED base yard with fire under the walkways",
	ep2: "Demoman under red laser beams",
	ep3: "The team on top of a train in the desert",
	ep4: "Mercs fighting a robot in a hall",
	ep5: "Mercs at the rail of a dark platform",
	ep6: "Spy and Sniper sitting in a robot base",
	ep7: "The whole RED team charging under a blue sky",
	ep8: "Engineer and Heavy in a pipe room",
	ep9: "Mercs on the deck of a ship at night",
	ep10: "A Titan Robot in a red room",
	ep10b: "Three prints of the underworld: a graveyard over lava and red caves",
	ep11: "Mercs in a dark warehouse",
	ep12: "RED mercs on a floor covered in money",
	ep12b1: "Heavy driving a bumper car",
	ep13: "A Sniper with a grappling hook in a canyon",
	ep14: "Soldier looking over Mann City at night",
	ep15: "A Robot Spy and a Sniper on a rooftop at dusk",
	ep16: "The team in a dark hall full of spikes",
	ep16b: "Heavy facing a robot in a lit corridor",
};

/** Episode header: the map's title card art, the chapter and the quick facts. */
export function EpisodeHero({
	art,
	ep,
	map,
	facts,
}: {
	art: string;
	ep: string;
	map: string;
	facts: [string, string][];
}) {
	return (
		<figure className="ma-hero not-prose">
			<img
				alt={ART_ALT[art] ?? ""}
				className="ma-hero-art"
				fetchPriority="high"
				height={540}
				loading="eager"
				src={`/img/${art}.webp`}
				width={960}
			/>
			<figcaption className="ma-hero-cap">
				<span className="ma-hero-ep">{ep}</span>
				<span className="ma-hero-map">{map}</span>
			</figcaption>
			<dl className="ma-facts">
				{facts.map(([k, v]) => (
					<div key={k}>
						<dt>{k}</dt>
						<dd>{v}</dd>
					</div>
				))}
			</dl>
		</figure>
	);
}

/** Links into the two long playthroughs, each at this episode's chapter. */
export function Watch({ soggy, volette }: { soggy?: number; volette?: number }) {
	const at = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
	return (
		<p className="ma-watch not-prose">
			<b>Watch it played</b>
			{soggy !== undefined ? (
				<a href={`https://www.youtube.com/watch?v=qFgatcm5yLQ&t=${soggy}s`} rel="noopener" target="_blank">
					Soggy Flaps <span>{at(soggy)}</span>
				</a>
			) : null}
			{volette !== undefined ? (
				<a href={`https://www.youtube.com/watch?v=siJf9KcD7KM&t=${volette}s`} rel="noopener" target="_blank">
					Volette1 <span>{volette >= 3600 ? `${Math.floor(volette / 3600)}:${at(volette % 3600).padStart(5, "0")}` : at(volette)}</span>
				</a>
			) : null}
		</p>
	);
}

/** A hand-written margin note, like the ones on the maps' signs. */
export function Note({ children }: { children: ReactNode }) {
	return <aside className="ma-note">{children}</aside>;
}

/** A row of robot portraits or class cards. */
export function Pics({ items }: { items: [string, string][] }) {
	return (
		<div className="ma-pics not-prose">
			{items.map(([src, label]) => (
				<figure key={src}>
					<img alt={label} height={160} loading="lazy" src={src} width={160} />
					<figcaption>{label}</figcaption>
				</figure>
			))}
		</div>
	);
}

/** One robot: portrait, a quick fact list and what it does. */
export function Robot({
	img,
	name,
	facts,
	quote,
	children,
}: {
	img: string;
	name?: string;
	facts: [string, string][];
	quote?: string;
	children?: ReactNode;
}) {
	return (
		<div className="ma-robot">
			<img alt={name ?? ""} className="ma-robot-img not-prose" height={240} loading="lazy" src={`/img/reapers/${img}.webp`} width={180} />
			<div className="ma-robot-body">
				<dl className="ma-facts not-prose">
					{facts.map(([k, v]) => (
						<div key={k}>
							<dt>{k}</dt>
							<dd>{v}</dd>
						</div>
					))}
				</dl>
				{quote ? <blockquote>{quote}</blockquote> : null}
				{children}
			</div>
		</div>
	);
}
