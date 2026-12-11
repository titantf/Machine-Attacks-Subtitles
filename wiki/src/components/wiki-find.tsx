"use client";

// The phone bar's search field. On phones the wiki bar sits right under the landing bar, which
// already says Wiki, so the bar holds a wide search field instead of a second title. On desktop
// the sidebar has fumadocs' own search box, so this one is hidden there (global.css).

import { useSearchContext } from "fumadocs-ui/contexts/search";
import { Search } from "lucide-react";

export function WikiFind() {
	const { setOpenSearch } = useSearchContext();
	return (
		<button className="ma-wiki-find" onClick={() => setOpenSearch(true)} type="button">
			<Search aria-hidden="true" />
			<span>Search maps, robots, guides</span>
		</button>
	);
}
