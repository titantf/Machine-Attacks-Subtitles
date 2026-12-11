import { Accordion, Accordions } from "fumadocs-ui/components/accordion";
import { Step, Steps } from "fumadocs-ui/components/steps";
import { Tab, Tabs } from "fumadocs-ui/components/tabs";
import defaultMdxComponents from "fumadocs-ui/mdx";
import type { MDXComponents } from "mdx/types";

import { ClassIcon } from "@/components/class-icon";
import { Download, DownloadList, DownloadTotal, EpisodeHero, Note, Pics, Robot, Watch } from "@/components/ma";
import { RobotDeck } from "@/components/robot-deck";
import { Appearances, Cast, CharacterGrid, Infobox, Lines, Main } from "@/components/wiki";

export function getMDXComponents(components?: MDXComponents) {
	return {
		...defaultMdxComponents,
		Accordion,
		Accordions,
		Appearances,
		Cast,
		CharacterGrid,
		ClassIcon,
		Download,
		DownloadList,
		DownloadTotal,
		EpisodeHero,
		Infobox,
		Lines,
		Main,
		Note,
		Pics,
		Robot,
		RobotDeck,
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
