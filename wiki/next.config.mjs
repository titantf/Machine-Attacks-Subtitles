import { createMDX } from "fumadocs-mdx/next";

const withMDX = createMDX();

// The wiki is a static export served by GitHub Pages under ma.titan.tf/wiki,
// next to the landing page in ../site. The Pages workflow copies out/ to site/wiki.
/** @type {import('next').NextConfig} */
const config = {
	basePath: "/wiki",
	images: { unoptimized: true },
	output: "export",
	poweredByHeader: false,
	reactStrictMode: true,
	trailingSlash: true,
};

export default withMDX(config);
