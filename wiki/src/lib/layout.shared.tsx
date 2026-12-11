import type { BaseLayoutProps } from "fumadocs-ui/layouts/shared";

import { WikiFind } from "@/components/wiki-find";

// The landing page's bar (components/site-chrome.tsx) carries the logo, the section links and
// the Wiki pill, so the wiki adds no title of its own: the sidebar starts with its search box,
// and the phone bar's title slot is a wide search field. No theme switch: the wiki is always dark.
export function baseOptions(): BaseLayoutProps {
	return {
		nav: { url: "/" },
		slots: { navTitle: WikiFind },
		themeSwitch: { enabled: false },
	};
}
