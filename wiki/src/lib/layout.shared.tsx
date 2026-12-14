import type { BaseLayoutProps } from "fumadocs-ui/layouts/shared";

// The landing page's bar (components/site-chrome.tsx) carries the logo and the section links,
// so the wiki's own title is just its name. No theme switch: like the landing page, the wiki
// follows the device's light or dark setting.
export function baseOptions(): BaseLayoutProps {
	return {
		nav: { title: <span className="ma-wiki-title">Wiki</span>, url: "/" },
		themeSwitch: { enabled: false },
	};
}
