import { RootProvider } from "fumadocs-ui/provider/next";
import type { Metadata, Viewport } from "next";

import { SiteBar, SiteFoot } from "@/components/site-chrome";

import "./global.css";

export const metadata: Metadata = {
	description:
		"The Machine Attacks wiki: how to beat all 21 maps of the Mann vs Machine story campaign, every episode's walkthrough, bosses, waves and secrets.",
	// Same square skull tile as the landing page (site/favicon.*), served from the site root.
	icons: {
		apple: "/apple-touch-icon.png",
		icon: [
			{ sizes: "32x32", url: "/favicon.ico" },
			{ type: "image/svg+xml", url: "/favicon.svg" },
		],
	},
	metadataBase: new URL("https://ma.titan.tf/wiki/"),
	title: { default: "Machine Attacks Wiki", template: "%s · Machine Attacks Wiki" },
};

// Same as the landing page: the bar on top is always night-coloured.
export const viewport: Viewport = { themeColor: "#101114", colorScheme: "dark" };

export default function Layout({ children }: LayoutProps<"/">) {
	return (
		<html lang="en" suppressHydrationWarning>
			<head>
				<link as="font" crossOrigin="" href="/fonts/Tektur-Variable.woff2" rel="preload" type="font/woff2" />
				<link as="font" crossOrigin="" href="/fonts/HankenGrotesk-Variable.woff2" rel="preload" type="font/woff2" />
				{/* Page views go to our own Plausible (data.amajor.ai): no cookies, live site only. */}
				{process.env.NODE_ENV === "production" && (
					<script
						data-domain="ma.titan.tf"
						defer
						src="https://data.amajor.ai/js/script.outbound-links.js"
					/>
				)}
			</head>
			<body className="flex min-h-screen flex-col">
				{/* Always dark, like the landing page: the shared header is dark, so a light page
				    under it looked broken. Device light mode and old saved choices are ignored. */}
				<RootProvider
					search={{ options: { api: "/wiki/api/search", type: "static" } }}
					theme={{ forcedTheme: "dark", defaultTheme: "dark", enableSystem: false, storageKey: "ma-wiki-look" }}
				>
					<SiteBar />
					{children}
					<SiteFoot />
				</RootProvider>
			</body>
		</html>
	);
}
