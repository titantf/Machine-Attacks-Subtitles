import { RootProvider } from "fumadocs-ui/provider/next";
import type { Metadata, Viewport } from "next";

import "./global.css";

export const metadata: Metadata = {
	description:
		"The Machine Attacks wiki: how to beat all 21 maps of the Mann vs Machine story campaign, every episode's walkthrough, bosses, waves and secrets.",
	icons: { icon: "/img/logo.webp" },
	metadataBase: new URL("https://ma.titan.tf/wiki/"),
	title: { default: "Machine Attacks Wiki", template: "%s · Machine Attacks Wiki" },
};

export const viewport: Viewport = {
	themeColor: [
		{ color: "#efe7d8", media: "(prefers-color-scheme: light)" },
		{ color: "#131416", media: "(prefers-color-scheme: dark)" },
	],
};

export default function Layout({ children }: LayoutProps<"/">) {
	return (
		<html lang="en" suppressHydrationWarning>
			<body className="flex min-h-screen flex-col">
				<RootProvider search={{ options: { api: "/wiki/api/search", type: "static" } }}>
					{children}
				</RootProvider>
			</body>
		</html>
	);
}
