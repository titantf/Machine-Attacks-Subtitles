import { loader } from "fumadocs-core/source";
import { lucideIconsPlugin } from "fumadocs-core/source/lucide-icons";
import { metaSchema, pageSchema } from "fumadocs-core/source/schema";
import { applyMdxPreset } from "fumadocs-mdx/config";
import { defineDocs } from "fumadocs-mdx/macro";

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

// The wiki lives at ma.titan.tf/wiki. Next adds the /wiki base path to every
// link, so page URLs here start at the root.
export const source = loader(
	{ docs: docs.toFumadocsSource() },
	{ baseUrl: "/", plugins: [lucideIconsPlugin()] }
);
