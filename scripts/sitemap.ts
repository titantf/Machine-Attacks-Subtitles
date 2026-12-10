// Writes the sitemap for ma.titan.tf: the landing page and every wiki page, each with the
// date its source file last changed in git. The Pages workflow runs it after the wiki build:
//   bun scripts/sitemap.ts site/sitemap.xml
// Needs the full git history (actions/checkout with fetch-depth: 0) for real dates.
import { execFileSync } from "node:child_process";
import { readdirSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

const SITE = "https://ma.titan.tf";
const root = join(import.meta.dir, "..");
const out = process.argv[2] ?? join(root, "site", "sitemap.xml");
const docs = join(root, "wiki", "content", "docs");

function lastChanged(file: string) {
	const date = execFileSync("git", ["log", "-1", "--format=%cI", "--", file], { cwd: root, encoding: "utf8" }).trim();
	return date || new Date().toISOString();
}

function mdxFiles(dir: string): string[] {
	return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
		e.isDirectory() ? mdxFiles(join(dir, e.name)) : e.name.endsWith(".mdx") ? [join(dir, e.name)] : []
	);
}

const pages = [{ file: join(root, "site", "index.html"), url: `${SITE}/` }];
for (const file of mdxFiles(docs)) {
	const slug = relative(docs, file).split(sep).join("/").replace(/\.mdx$/, "").replace(/(^|\/)index$/, "");
	pages.push({ file, url: `${SITE}/wiki/${slug ? `${slug}/` : ""}` });
}
pages.sort((a, b) => a.url.localeCompare(b.url, "en", { numeric: true }));

const xml = [
	'<?xml version="1.0" encoding="UTF-8"?>',
	'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
	...pages.map((p) => `  <url><loc>${p.url}</loc><lastmod>${lastChanged(relative(root, p.file))}</lastmod></url>`),
	"</urlset>",
	"",
].join("\n");

writeFileSync(out, xml);
console.log(`${pages.length} URLs written to ${out}`);
