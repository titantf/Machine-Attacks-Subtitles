import type { BaseLayoutProps } from "fumadocs-ui/layouts/shared";
import { ArrowUpRight } from "lucide-react";

export const landing = "https://ma.titan.tf";

function Wordmark() {
	return (
		<span className="ma-mark">
			<img alt="" height={28} src="/img/logo.webp" width={28} />
			<span className="ma-mark-name">Machine Attacks</span>
			<span className="ma-mark-tag">wiki</span>
		</span>
	);
}

export function baseOptions(): BaseLayoutProps {
	return {
		githubUrl: "https://github.com/TitanTF/Machine-Attacks-Subtitles",
		links: [
			{ external: true, icon: <ArrowUpRight />, text: "ma.titan.tf", url: landing },
			{ external: true, icon: <ArrowUpRight />, text: "Play on titan.tf", url: "https://titan.tf" },
		],
		nav: { title: <Wordmark />, url: "/" },
	};
}

