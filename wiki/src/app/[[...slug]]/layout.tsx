import { DocsLayout } from "fumadocs-ui/layouts/docs";

import { baseOptions } from "@/lib/layout.shared";
import { source } from "@/lib/source";

export default function Layout({ children }: LayoutProps<"/[[...slug]]">) {
	return (
		<DocsLayout sidebar={{ collapsible: false }} tree={source.getPageTree()} {...baseOptions()}>
			{children}
		</DocsLayout>
	);
}
