import type { ReactNode } from "react";

// Pictures come from the landing page next door (ma.titan.tf/img), so they are
// plain <img> tags with root paths, outside the /wiki base path.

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
			<img alt="" className="ma-hero-art" height={540} loading="eager" src={`/img/${art}.webp`} width={960} />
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
					<img alt="" height={160} loading="lazy" src={src} width={160} />
					<figcaption>{label}</figcaption>
				</figure>
			))}
		</div>
	);
}

/** One robot: portrait, a quick fact list and what it does. */
export function Robot({
	img,
	facts,
	quote,
	children,
}: {
	img: string;
	facts: [string, string][];
	quote?: string;
	children?: ReactNode;
}) {
	return (
		<div className="ma-robot">
			<img alt="" className="ma-robot-img not-prose" height={240} loading="lazy" src={`/img/reapers/${img}.webp`} width={180} />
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
