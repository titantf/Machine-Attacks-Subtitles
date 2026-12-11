import type { ReactNode } from "react";

import { ClassIcon, portraitClass } from "@/components/class-icon";
import { HeroArt } from "@/components/hero-art";
import { RobotModel } from "@/components/robot-stage";

import { downloads, episodes, gb, totalMb } from "@/lib/downloads";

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
			<HeroArt alt={ART_ALT[art] ?? ""} src={`/img/${art}.webp`} />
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

const mb = (n: number) => `${n.toFixed(1)} MB`;

/** This episode's GameBanana download: hamn's new version first, redmyclan's original second. */
export function Download({ ep }: { ep: string }) {
	const d = downloads[ep];
	if (!d) return null;
	const size = d.files.reduce((s, f) => s + f.mb, 0);
	return (
		<div className="ma-dl not-prose">
			<div className="ma-dl-row">
				<a className="ma-dl-main" href={gb(d.hamn)} rel="noopener" target="_blank">
					Download <span>hamn's new version, {mb(size)}</span>
				</a>
				<a className="ma-dl-alt" href={gb(d.original)} rel="noopener" target="_blank">
					redmyclan's original
				</a>
			</div>
			<p className="ma-dl-maps">
				{d.files.length > 1 ? "Maps to load: " : "Map to load: "}
				{d.files.map((f, i) => (
					<span key={f.map}>
						{i > 0 ? ", " : null}
						<b>{f.map}</b>
					</span>
				))}
				. {d.note ? `${d.note} ` : null}
				<a href="/wiki/guide/getting-started/#install">How to install</a>
			</p>
		</div>
	);
}

/** Every episode's download in one list, for the getting started page. */
export function DownloadList() {
	return (
		<ol className="ma-dl-list not-prose">
			{episodes.map(([slug, ep, title]) => {
				const d = downloads[slug];
				const size = d.files.reduce((s, f) => s + f.mb, 0);
				return (
					<li key={slug}>
						<a className="ma-dl-ep" href={`/wiki/episodes/${slug}/`}>
							<span>Episode {ep}</span>
							{title}
						</a>
						<span className="ma-dl-map">
							{d.files.map((f) => f.map).join(", ")}
						</span>
						<span className="ma-dl-size">{mb(size)}</span>
						<span className="ma-dl-go">
							<a href={gb(d.hamn)} rel="noopener" target="_blank" aria-label={`Episode ${ep}, hamn's new version on GameBanana`}>
								New version
							</a>
							<a href={gb(d.original)} rel="noopener" target="_blank" aria-label={`Episode ${ep}, redmyclan's original on GameBanana`}>
								Original
							</a>
						</span>
					</li>
				);
			})}
		</ol>
	);
}

/** Total size of hamn's full set, for the install guide. */
export function DownloadTotal() {
	return <>{totalMb.toLocaleString("en")} MB</>;
}

/** A hand-written margin note, like the ones on the maps' signs. */
export function Note({ children }: { children: ReactNode }) {
	return <aside className="ma-note">{children}</aside>;
}

/** A row of robot portraits or class cards. */
/** A row of portraits. A third item value is the page the tile opens (a wiki path, without /wiki). */
export function Pics({ items }: { items: [string, string, string?][] }) {
	return (
		<div className="ma-pics not-prose" data-n={items.length}>
			{items.map(([src, label, href]) => {
				const tile = (
					<figure key={href ? undefined : src}>
						<img alt={href ? "" : label} height={160} loading="lazy" src={src} width={160} />
						<figcaption>
							<ClassIcon cls={portraitClass(src)} />
							{label}
						</figcaption>
					</figure>
				);
				return href ? (
					<a aria-label={label} href={`/wiki${href}`} key={src}>
						{tile}
					</a>
				) : (
					tile
				);
			})}
		</div>
	);
}

// The class each single robot is in the mission files (scripts/population/mvm_ma_*.pop), for
// its voice: bosses speak in the giant voice; Late Backup is a normal-size Sniper. Gray Mann is
// not a robot and says nothing.
const VOICES: Record<string, [string, boolean]> = {
	bannai: ["Demoman", true],
	cymanic: ["Soldier", true],
	duvada: ["Sniper", true],
	giantsoldier: ["Soldier", true],
	jakete: ["Scout", true],
	keeper: ["Pyro", true],
	krizauba: ["Medic", true],
	latebackup: ["Sniper", false],
	maha: ["Pyro", true],
	metalgen: ["Spy", true],
	spencer: ["Heavy", true],
	tankheavy: ["Heavy", true],
	tinke: ["Engineer", true],
	titan: ["Heavy", true],
};

/** One robot: portrait (in 3D when it has a model in site/models), a quick fact list and what it does. */
export function Robot({
	img,
	model,
	name,
	facts,
	quote,
	children,
}: {
	img: string;
	model?: string;
	name?: string;
	facts: [string, string][];
	quote?: string;
	children?: ReactNode;
}) {
	return (
		<div className="ma-robot">
			{model ? (
				<RobotModel
					alt={name ?? ""}
					cls={VOICES[model]?.[0]}
					giant={VOICES[model]?.[1]}
					model={`/models/${model}.glb`}
					poster={`/img/reapers/${img}.webp`}
				/>
			) : (
				<img alt={name ?? ""} className="ma-robot-img not-prose" height={240} loading="lazy" src={`/img/reapers/${img}.webp`} width={180} />
			)}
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
