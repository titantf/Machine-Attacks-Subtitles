// The parts that make the wiki read like a wiki: an infobox on every character page, the
// appearances table and every line a character speaks, a cast row on every episode page,
// "Main article" notes, the navbox and "What links here". All of it is built from
// lib/characters.ts, the subtitles and the mission files, so it never goes stale.

import Link from "next/link";
import type { ReactNode } from "react";

import { ClassIcon } from "@/components/class-icon";
import { RobotModel } from "@/components/robot-stage";
import { appearancesOf, bossAnchor, castOf, EPISODES, epLabel, episodeOf, linesOf } from "@/lib/cast";
import { byId, type Character, CHARACTERS, charUrl, GROUPS, groupUrl } from "@/lib/characters";

const hp = (n: number) => n.toLocaleString("en");
const epUrl = (slug: string) => `/episodes/${slug}`;
const epTitle = (slug: string) => {
	const e = episodeOf(slug);
	return e ? `${epLabel(slug)}: ${e.title}` : slug;
};
const plural = (n: number, one: string, many = `${one}s`) => `${hp(n)} ${n === 1 ? one : many}`;

function need(id: string) {
	const c = byId(id);
	if (!c) throw new Error(`No character "${id}" in lib/characters.ts`);
	return c;
}

function Portrait({ c }: { c: Character }) {
	if (c.model)
		return <RobotModel alt={c.name} cls={c.human ? undefined : c.cls} giant={c.giant} model={c.model} poster={c.img} />;
	return <img alt={c.name} className="ma-robot-img not-prose" height={240} loading="eager" src={c.img} width={180} />;
}

/** The box at the top right of a character page: portrait, side, first and last episode, fights, lines. */
export function Infobox({ id }: { id: string }) {
	const c = need(id);
	const apps = appearancesOf(c);
	const lines = linesOf(c).length;
	const first = apps[0]?.ep;
	const last = apps.at(-1)?.ep;
	const fights = apps.filter((a) => a.fight);
	return (
		<aside aria-label={`${c.name} at a glance`} className="ma-ibox not-prose">
			<p className="ma-ibox-name">
				<ClassIcon cls={c.cls} />
				{c.name}
			</p>
			<Portrait c={c} />
			<dl>
				{c.cls ? (
					<div>
						<dt>Class</dt>
						<dd>
							<Link href="/guide/classes">{c.cls}</Link>
						</dd>
					</div>
				) : null}
				<div>
					<dt>Side</dt>
					<dd>{c.side}</dd>
				</div>
				{first ? (
					<div>
						<dt>First seen</dt>
						<dd>
							<Link href={epUrl(first)}>{epTitle(first)}</Link>
						</dd>
					</div>
				) : null}
				{last && last !== first ? (
					<div>
						<dt>Last seen</dt>
						<dd>
							<Link href={epUrl(last)}>{epTitle(last)}</Link>
						</dd>
					</div>
				) : null}
				{fights.length ? (
					<div>
						<dt>Fought in</dt>
						<dd>
							{fights.map((a, i) => (
								<span key={a.ep}>
									{i > 0 ? ", " : null}
									<Link href={`${epUrl(a.ep)}${bossAnchor(a.ep)}`}>{epLabel(a.ep)}</Link>
								</span>
							))}
						</dd>
					</div>
				) : null}
				{(c.facts ?? []).map(([k, v]) => (
					<div key={k}>
						<dt>{k}</dt>
						<dd>{v}</dd>
					</div>
				))}
				<div>
					<dt>Episodes</dt>
					<dd>
						<a href="#appearances">{plural(apps.length, "episode")}</a>
					</dd>
				</div>
				{lines ? (
					<div>
						<dt>Lines</dt>
						<dd>
							<a href="#lines">{plural(lines, "line")}</a>
						</dd>
					</div>
				) : null}
			</dl>
			{c.quote ? <blockquote>{c.quote}</blockquote> : null}
		</aside>
	);
}

/** Every episode a character is in, and what they do there. */
export function Appearances({ id }: { id: string }) {
	const c = need(id);
	const apps = appearancesOf(c);
	if (!apps.length) return null;
	return (
		<ol className="ma-apps not-prose">
			{apps.map((a) => (
				<li key={a.ep}>
					<Link className="ma-apps-ep" href={epUrl(a.ep)}>
						<span>{epLabel(a.ep)}</span>
						{episodeOf(a.ep)?.title}
					</Link>
					<span className="ma-apps-what">
						{a.fight ? (
							<Link className="ma-tag ma-tag-boss" href={`${epUrl(a.ep)}${bossAnchor(a.ep)}`}>
								{a.fight}
							</Link>
						) : null}
						{a.lines ? (
							<a className="ma-tag" href={`#lines-${a.ep}`}>
								{plural(a.lines, "line")}
							</a>
						) : null}
						{a.sent.map((s) => (
							<span className="ma-tag ma-tag-file" key={s.name}>
								{s.name}
								{s.hp > 1 ? `, ${hp(s.hp)} HP` : null}
							</span>
						))}
					</span>
				</li>
			))}
		</ol>
	);
}

/** A line with its stage directions, such as *Shutting down*, in italics. */
const spoken = (text: string) => text.split(/\*([^*]+)\*/).map((part, i) => (i % 2 ? <em key={i}>{part}</em> : part));

/** Every line a character speaks in the rewritten subtitles, episode by episode. */
export function Lines({ id }: { id: string }) {
	const c = need(id);
	const all = linesOf(c);
	if (!all.length) return <p>{c.name} has no spoken lines in the subtitles.</p>;
	const eps = [...new Set(all.map((l) => l.ep))];
	const open = all.length <= 14;
	return (
		<div className="ma-lines not-prose">
			{eps.map((ep, i) => {
				const mine = all.filter((l) => l.ep === ep);
				return (
					<details id={`lines-${ep}`} key={ep} open={open || i === 0}>
						<summary>
							<b>{epTitle(ep)}</b>
							<span>{plural(mine.length, "line")}</span>
						</summary>
						<ul>
							{mine.map((l) => (
								<li key={l.text}>{spoken(l.text)}</li>
							))}
						</ul>
					</details>
				);
			})}
			<p className="ma-lines-src">
				From the campaign's <a href="https://github.com/TitanTF/Machine-Attacks-Subtitles/tree/master/Updated">rewritten subtitles</a>.
			</p>
		</div>
	);
}

function Card({ c, note }: { c: Character; note?: string }) {
	return (
		<Link className="ma-card" href={charUrl(c.id)}>
			<img alt="" height={96} loading="lazy" src={c.face ?? c.img} width={96} />
			<b>
				<ClassIcon cls={c.cls} />
				{c.name}
			</b>
			<span>{note ?? c.blurb}</span>
		</Link>
	);
}

/** The characters in one episode, as a row of cards: fights first, then by how much they talk. */
export function Cast({ ep }: { ep: string }) {
	const cast = castOf(ep)
		.map((c) => ({ a: appearancesOf(c).find((x) => x.ep === ep)!, c }))
		.sort((x, y) => Number(!!y.a.fight) - Number(!!x.a.fight) || y.a.lines - x.a.lines);
	if (!cast.length) return null;
	return (
		<section aria-label="Characters in this episode" className="ma-cast not-prose">
			<p className="ma-cast-head">Characters</p>
			<div className="ma-cast-row">
				{cast.map(({ a, c }) => (
					<Card c={c} key={c.id} note={a.fight ?? (a.lines ? plural(a.lines, "line") : a.sent.length ? "In the mission file" : undefined)} />
				))}
			</div>
		</section>
	);
}

/** Every character, grouped, for the Characters front page. The Reapers have their own page under Robots. */
export function CharacterGrid() {
	return (
		<div className="not-prose">
			{GROUPS.filter(([g]) => g !== "reapers").map(([g, label]) => (
				<section className="ma-chargroup" key={g}>
					<h2 id={g}>{label}</h2>
					<div className="ma-cast-row ma-cast-grid">
						{CHARACTERS.filter((c) => c.group === g).map((c) => (
							<Card c={c} key={c.id} />
						))}
					</div>
				</section>
			))}
		</div>
	);
}

/** A wiki "Main article" note under a heading. */
export function Main({ to, children }: { to: string; children: ReactNode }) {
	return (
		<p className="ma-main not-prose">
			Main article: <Link href={to}>{children}</Link>
		</p>
	);
}

/** Every character and episode, at the foot of character and episode pages. */
export function Navbox() {
	return (
		<nav aria-label="Characters and episodes" className="ma-navbox not-prose">
			{GROUPS.map(([g, label]) => (
				<div key={g}>
					<Link href={groupUrl(g)}>{label}</Link>
					<p>
						{CHARACTERS.filter((c) => c.group === g).map((c) => (
							<Link href={charUrl(c.id)} key={c.id}>
								<ClassIcon cls={c.cls} />
								{c.name}
							</Link>
						))}
					</p>
				</div>
			))}
			<div>
				<Link href="/episodes">Episodes</Link>
				<p>
					{EPISODES.map((e) => (
						<Link href={epUrl(e.slug)} key={e.slug} title={e.title}>
							{e.slug.replace(/^ep/, "")}
						</Link>
					))}
				</p>
			</div>
		</nav>
	);
}

/** "What links here": every page with a link to this one, grouped by section. */
export function Backlinks({ pages }: { pages: { url: string; title: string; section?: string }[] }) {
	if (!pages.length) return null;
	const groups = new Map<string, typeof pages>();
	for (const p of pages) groups.set(p.section ?? "Main pages", [...(groups.get(p.section ?? "Main pages") ?? []), p]);
	return (
		<section aria-labelledby="ma-backlinks" className="ma-backlinks not-prose">
			<p id="ma-backlinks">What links here</p>
			{[...groups].map(([section, list]) => (
				<div key={section}>
					<span>{section}</span>
					<ul>
						{list.map((p) => (
							<li key={p.url}>
								<Link href={p.url}>{p.title}</Link>
							</li>
						))}
					</ul>
				</div>
			))}
		</section>
	);
}
