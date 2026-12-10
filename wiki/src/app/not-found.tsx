import type { Metadata } from "next";

// The static export writes this as /wiki/404.html and /wiki/_not-found/ (Next marks both noindex).
// Its own title, so it does not repeat the wiki home's.
export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
	return (
		<main className="ma-wrap flex flex-1 flex-col items-start justify-center gap-4 py-24">
			<h1 className="text-3xl font-bold">Page not found</h1>
			<p>That page is not in the wiki. It may have moved.</p>
			<a className="underline" href="/wiki/">
				Back to the wiki
			</a>
		</main>
	);
}
