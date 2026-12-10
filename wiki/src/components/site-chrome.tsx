// The landing page's own top bar and footer (site/index.html), so the wiki reads as one more
// page of ma.titan.tf. Plain <a> on purpose: these go to the landing page, outside the /wiki
// basePath that next/link would add.

const SECTIONS = [
	{ href: "/#story", label: "Story", wide: true },
	{ href: "/#reapers", label: "Reapers" },
	{ href: "/#bonuses", label: "Bonuses" },
	{ href: "/#maps", label: "Maps" },
	{ href: "/#watch", label: "Watch" },
	{ href: "/#play", label: "Play" },
];

export function SiteBar() {
	return (
		<header className="ma-bar">
			<div className="ma-wrap ma-bar-in">
				<a className="ma-bar-mark" href="/">
					<img alt="Machine Attacks" height={85} src="/img/logo.webp" width={330} />
				</a>
				<nav aria-label="Sections">
					{SECTIONS.map((s) => (
						<a className={s.wide ? "nav-wide" : undefined} href={s.href} key={s.href}>
							{s.label}
						</a>
					))}
					<a aria-current="page" href="/wiki/">
						Wiki
					</a>
				</nav>
			</div>
		</header>
	);
}

export function SiteFoot() {
	return (
		<>
			<div aria-hidden="true" className="ma-hazard" />
			<footer className="ma-foot">
				<div className="ma-wrap ma-foot-in">
					<p>A titan.tf community page. Team Fortress 2 is a trademark of Valve Corporation.</p>
					<nav aria-label="Links">
						<a href="https://titan.tf">titan.tf</a>
						<a href="/">Machine Attacks</a>
						<a href="https://github.com/TitanTF/Machine-Attacks-Subtitles">GitHub</a>
					</nav>
				</div>
			</footer>
		</>
	);
}
