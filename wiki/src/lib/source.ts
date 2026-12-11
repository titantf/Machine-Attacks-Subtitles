import { type LoaderPlugin, loader } from "fumadocs-core/source";
import { createElement, Fragment } from "react";
import { lucideIconsPlugin } from "fumadocs-core/source/lucide-icons";
import { metaSchema, pageSchema } from "fumadocs-core/source/schema";
import { applyMdxPreset } from "fumadocs-mdx/config";
import { defineDocs } from "fumadocs-mdx/macro";

import { ClassIcon } from "@/components/class-icon";
import { byId } from "@/lib/characters";

const docs = defineDocs({
	dir: "content/docs",
	docs: {
		mdxOptions: applyMdxPreset({
			// Search previews show a note's text, not its <Callout> tag
			remarkStructureOptions: { filterElement: () => false },
			rehypeCodeOptions: {
				defaultColor: false,
				themes: { dark: "github-dark-default", light: "github-light-high-contrast" },
			},
		}),
		schema: pageSchema,
	},
	meta: { schema: metaSchema },
});

const EPISODE = /^Episode (\w+): (.+)$/;

/**
 * Shorter sidebar labels. The wiki home is just "Home" (the bar above already says Wiki), and
 * inside the Episodes folder "Episode 5: Into the Deep" becomes a number chip and "Into the Deep",
 * so the list reads as a column of numbers instead of 21 rows starting with the same word.
 * Character and Reaper pages get their class emblem before the name.
 * Page titles, search and the page footer keep the full names.
 */
const sidebarLabels: LoaderPlugin = {
	name: "ma:sidebar-labels",
	transformPageTree: {
		file(node, filePath) {
			if (filePath === "index.mdx") return { ...node, name: "Home" };
			const who = /^(?:characters|robots\/reapers)\/([a-z-]+)\.mdx$/.exec(filePath ?? "");
			const cls = who ? byId(who[1])?.cls : undefined;
			if (cls && typeof node.name === "string") return { ...node, name: createElement(Fragment, null, createElement(ClassIcon, { cls }), node.name) };
			const ep = typeof node.name === "string" && filePath?.startsWith("episodes/") ? EPISODE.exec(node.name) : null;
			if (!ep) return node;
			return {
				...node,
				name: createElement(
					Fragment,
					null,
					createElement("span", { "aria-hidden": true, className: "ma-sb-n" }, ep[1]),
					createElement("span", { className: "sr-only" }, `Episode ${ep[1]}: `),
					ep[2]
				),
			};
		},
	},
};

// The wiki lives at ma.titan.tf/wiki. Next adds the /wiki base path to every
// link, so page URLs here start at the root.
export const source = loader(
	{ docs: docs.toFumadocsSource() },
	{ baseUrl: "/", plugins: [lucideIconsPlugin(), sidebarLabels] }
);
