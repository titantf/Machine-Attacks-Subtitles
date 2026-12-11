import { DocsBody, DocsDescription, DocsPage, DocsTitle } from "fumadocs-ui/layouts/docs/page";
import { createRelativeLink } from "fumadocs-ui/mdx";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";

import { ClassIcon } from "@/components/class-icon";
import { getMDXComponents } from "@/components/mdx";
import { Backlinks, Navbox } from "@/components/wiki";
import { backlinksTo, sidebarOrder } from "@/lib/backlinks";
import { byId, charUrl } from "@/lib/characters";
import { source } from "@/lib/source";

const SITE = "https://ma.titan.tf";
type WikiPage = NonNullable<ReturnType<typeof source.getPage>>;

/** The page's address on ma.titan.tf, with the /wiki base path and the trailing slash the export uses. */
function pageUrl(url: string) {
	return `${SITE}/wiki${url === "/" ? "/" : `${url}/`}`;
}

/** The share card for a page: site/img/og/<slug>.jpg (see scripts/og/README.md), or the wiki's own card when a page has none. */
function shareImage(slugs: string[]) {
	const name = slugs.length === 0 ? "wiki" : slugs.join("/");
	// The build runs in wiki/, next to the landing page's site/ folder.
	const card = existsSync(join(process.cwd(), "..", "site", "img", "og", `${name}.jpg`)) ? name : "wiki";
	return `${SITE}/img/og/${card}.jpg`;
}

/** When the page's source file last changed in git, or undefined without history (the Pages workflow fetches all of it). */
function lastChanged(page: WikiPage) {
	try {
		const file = join("content", "docs", page.path);
		return execFileSync("git", ["log", "-1", "--format=%cI", "--", file], { encoding: "utf8" }).trim() || undefined;
	} catch {
		return undefined;
	}
}

/** Machine Attacks > Wiki > section > page, skipping folders that have no page of their own. */
function breadcrumbs(slugs: string[]) {
	const crumbs: { name: string; url: string }[] = [
		{ name: "Machine Attacks", url: `${SITE}/` },
		{ name: "Wiki", url: `${SITE}/wiki/` },
	];
	for (let i = 1; i <= slugs.length; i++) {
		const page = source.getPage(slugs.slice(0, i));
		if (page) crumbs.push({ name: page.data.title, url: pageUrl(page.url) });
	}
	return {
		"@type": "BreadcrumbList",
		itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", item: c.url, name: c.name, position: i + 1 })),
	};
}

/**
 * Previous and next under each page, in sidebar order, with the full page titles: the sidebar
 * shortens episode names to a number and a name, which would read oddly down here.
 */
function neighbours(page: WikiPage) {
	const urls = [...sidebarOrder().keys()];
	const at = urls.indexOf(page.url);
	const item = (url: string | undefined) => {
		const p = url ? source.getPages().find((x) => x.url === url) : undefined;
		return p ? { description: p.data.description, name: p.data.title, url: p.url } : undefined;
	};
	return at === -1 ? {} : { next: item(urls[at + 1]), previous: item(urls[at - 1]) };
}

/** Structured data: the breadcrumb trail on every page, and an Article for every page but the wiki home. */
function structuredData(page: WikiPage) {
	const url = pageUrl(page.url);
	const titan = { "@type": "Organization", name: "titan.tf", url: "https://titan.tf" };
	const graph: Record<string, unknown>[] = [breadcrumbs(page.slugs)];
	if (page.slugs.length > 0) {
		graph.push({
			"@type": "Article",
			about: { "@type": "VideoGame", name: "Machine Attacks", url: `${SITE}/` },
			author: titan,
			dateModified: lastChanged(page),
			description: page.data.description,
			headline: page.data.title,
			image: shareImage(page.slugs),
			inLanguage: "en",
			isPartOf: { "@type": "WebSite", name: "Machine Attacks", url: `${SITE}/` },
			mainEntityOfPage: url,
			publisher: titan,
			url,
		});
	}
	return { "@context": "https://schema.org", "@graph": graph };
}

export default async function Page(props: PageProps<"/[[...slug]]">) {
	const params = await props.params;
	const page = source.getPage(params.slug);
	if (!page) notFound();

	const MDX = page.data.body;
	// A character or Reaper page puts its class emblem before the name.
	const who = byId(page.slugs.at(-1) ?? "");
	const cls = who && charUrl(who.id) === `/${page.slugs.join("/")}` ? who.cls : undefined;
	return (
		<DocsPage footer={{ items: neighbours(page) }} full={page.data.full} toc={page.data.toc}>
			<script
				dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData(page)).replace(/</g, "\\u003c") }}
				type="application/ld+json"
			/>
			{/* The header already says Wiki, so the home page heading is just the game (the tab title keeps "Wiki") */}
			<DocsTitle>
				<ClassIcon cls={cls} />
				{page.slugs.length === 0 ? "Machine Attacks" : page.data.title}
			</DocsTitle>
			<DocsDescription>{page.data.description}</DocsDescription>
			<DocsBody>
				<MDX components={getMDXComponents({ a: createRelativeLink(source, page) })} />
			</DocsBody>
			{page.slugs.length > 0 ? <Backlinks pages={backlinksTo(page.url)} /> : null}
			{["characters", "episodes"].includes(page.slugs[0] ?? "") || page.slugs[1] === "reapers" ? <Navbox /> : null}
		</DocsPage>
	);
}

export function generateStaticParams() {
	return source.generateParams();
}

export async function generateMetadata(props: PageProps<"/[[...slug]]">): Promise<Metadata> {
	const params = await props.params;
	const page = source.getPage(params.slug);
	if (!page) notFound();
	const url = pageUrl(page.url);
	const title = page.data.title;
	const description = page.data.description;
	// The card shows the page's title, so the title is its alt text.
	const image = { alt: title, height: 630, type: "image/jpeg", url: shareImage(page.slugs), width: 1200 };
	return {
		alternates: { canonical: url },
		description,
		openGraph: {
			description,
			images: [image],
			locale: "en_US",
			siteName: "Machine Attacks Wiki",
			title,
			type: page.slugs.length === 0 ? "website" : "article",
			url,
		},
		title: page.slugs.length === 0 ? { absolute: title } : title,
		twitter: {
			card: "summary_large_image",
			description,
			images: [{ alt: title, url: image.url }],
			title,
		},
	};
}
