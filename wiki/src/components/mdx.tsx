import { Accordion, Accordions } from "fumadocs-ui/components/accordion";
import { Step, Steps } from "fumadocs-ui/components/steps";
import { Tab, Tabs } from "fumadocs-ui/components/tabs";
import defaultMdxComponents from "fumadocs-ui/mdx";
import type { MDXComponents } from "mdx/types";

import { Download, DownloadList, DownloadTotal, EpisodeHero, Note, Pics, Robot, Watch } from "@/components/ma";

export function getMDXComponents(components?: MDXComponents) {
	return {
		...defaultMdxComponents,
		Accordion,
		Accordions,
		Download,
		DownloadList,
		DownloadTotal,
		EpisodeHero,
		Note,
		Pics,
		Robot,
		Step,
		Steps,
		Tab,
		Tabs,
		Watch,
		...components,
	} satisfies MDXComponents;
}

export const useMDXComponents = getMDXComponents;

declare global {
	type MDXProvidedComponents = ReturnType<typeof getMDXComponents>;
}
