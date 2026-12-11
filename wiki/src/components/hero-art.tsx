"use client";
// The episode hero image. It is a client component on purpose: React adds a preload hint for
// an eager image to the server data, and Next fetches that data for every episode link on
// screen, so each visible link downloaded its episode's art. Rendered here, the hint only
// goes into this page's own HTML.
export function HeroArt({ alt, src }: { alt: string; src: string }) {
	return (
		<img
			alt={alt}
			className="ma-hero-art"
			fetchPriority="high"
			height={540}
			loading="eager"
			src={src}
			width={960}
		/>
	);
}
