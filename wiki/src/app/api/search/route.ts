import { createFromSource } from "fumadocs-core/search/server";

import { source } from "@/lib/source";

// Built once into a static file; the search box downloads it and searches in the browser.
export const revalidate = false;
export const { staticGET: GET } = createFromSource(source, { language: "english" });
