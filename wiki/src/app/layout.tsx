import { RootProvider } from "fumadocs-ui/provider/next";
import type { Metadata, Viewport } from "next";

import { SiteBar, SiteFoot } from "@/components/site-chrome";

import "./global.css";

export const metadata: Metadata = {
	description:
		"The Machine Attacks wiki: how to beat all 21 maps of the Mann vs Machine story campaign, every episode's walkthrough, bosses, waves and secrets.",
	icons: { icon: "/img/reaper.webp" },
	metadataBase: new URL("https://ma.titan.tf/wiki/"),
	title: { default: "Machine Attacks Wiki", template: "%s · Machine Attacks Wiki" },
};

// Same as the landing page: the bar on top is always night-coloured.
export const viewport: Viewport = { themeColor: "#101114" };

export default function Layout({ children }: LayoutProps<"/">) {
	return (
		<html lang="en" suppressHydrationWarning>
			<head>
				<link as="font" crossOrigin="" href="/fonts/Tektur-Variable.woff2" rel="preload" type="font/woff2" />
				<link as="font" crossOrigin="" href="/fonts/HankenGrotesk-Variable.woff2" rel="preload" type="font/woff2" />
			</head>
			<body className="flex min-h-screen flex-col">
				{/* Follows the device setting like the landing page. A new storage key, so a choice
				    saved by the old theme switch cannot pin anyone to one look. */}
				<RootProvider
					search={{ options: { api: "/wiki/api/search", type: "static" } }}
					theme={{ defaultTheme: "system", enableSystem: true, storageKey: "ma-wiki-look" }}
				>
					<SiteBar />
					{children}
					<SiteFoot />
				</RootProvider>
			</body>
		</html>
	);
}
