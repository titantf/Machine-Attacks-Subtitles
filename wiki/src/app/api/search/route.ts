import { createFromSource } from "fumadocs-core/search/server";

import { source } from "@/lib/source";

// Built once into a static file; the search box downloads it and searches in the browser.
// Results come in order of relevance, never sorted by a field, so the sort tables stay out of the file.
export const revalidate = false;
export const { staticGET: GET } = createFromSource(source, { language: "english", sort: { enabled: false } });
