import { DocsBody, DocsDescription, DocsPage, DocsTitle } from "fumadocs-ui/layouts/docs/page";
import { createRelativeLink } from "fumadocs-ui/mdx";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { existsSync } from "node:fs";
import { join } from "node:path";

import { getMDXComponents } from "@/components/mdx";
import { source } from "@/lib/source";

const SITE = "https://ma.titan.tf";

/** The page's address on ma.titan.tf, with the /wiki base path and the trailing slash the export uses. */
function pageUrl(url: string) {
	return `${SITE}/wiki${url === "/" ? "/" : `${url}/`}`;
}

/** The share card for a page: site/img/og/<slug>.jpg (see scripts/og/README.md), or the wiki's own card when a page has none. */
function shareImage(slugs: string[]) {
	const name = slugs.length === 0 ? "wiki" : slugs.join("/");
	const card = existsSync(join(process.cwd(), "..", "site", "img", "og", `${name}.jpg`)) ? name : "wiki";
	return `${SITE}/img/og/${card}.jpg`;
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
		"@context": "https://schema.org",
		"@type": "BreadcrumbList",
		itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", item: c.url, name: c.name, position: i + 1 })),
	};
}

export default async function Page(props: PageProps<"/[[...slug]]">) {
	const params = await props.params;
	const page = source.getPage(params.slug);
	if (!page) notFound();

	const MDX = page.data.body;
	return (
		<DocsPage full={page.data.full} toc={page.data.toc}>
			<script
				dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs(page.slugs)).replace(/</g, "\\u003c") }}
				type="application/ld+json"
			/>
			<DocsTitle>{page.data.title}</DocsTitle>
			<DocsDescription>{page.data.description}</DocsDescription>
			<DocsBody>
				<MDX components={getMDXComponents({ a: createRelativeLink(source, page) })} />
			</DocsBody>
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
	const image = { alt: title, height: 630, type: "image/jpeg", url: shareImage(page.slugs), width: 1200 };
	return {
		alternates: { canonical: url },
		description: page.data.description,
		openGraph: {
			description: page.data.description,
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
			description: page.data.description,
			images: [{ alt: title, url: image.url }],
			title,
		},
	};
}
