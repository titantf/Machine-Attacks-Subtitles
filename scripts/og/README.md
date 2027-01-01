# Share images

1200 x 630 JPG cards for Open Graph and Twitter (`summary_large_image`). One per page. Made from the site's own art, fonts and colours; the words on each card are the page's own title and description.

Use absolute URLs, for example `https://ma.titan.tf/img/og/episodes/ep7.jpg`, with `og:image:width` 1200, `og:image:height` 630 and `og:image:alt` set to the page title.

| Image | Page |
| --- | --- |
| `home.jpg` | `/` |
| `wiki.jpg` | `/wiki/` |
| `episodes.jpg` | `/wiki/episodes/` |
| `episodes/<slug>.jpg` | `/wiki/episodes/<slug>/` (ep1 to ep16b, 20 pages) |
| `robots/reapers.jpg` | `/wiki/robots/reapers/` |
| `robots/bosses.jpg` | `/wiki/robots/bosses/` |
| `robots/common-robots.jpg` | `/wiki/robots/common-robots/` |
| `guide/getting-started.jpg` | `/wiki/guide/getting-started/` |
| `guide/beat-the-campaign.jpg` | `/wiki/guide/beat-the-campaign/` |
| `guide/classes.jpg` | `/wiki/guide/classes/` |
| `guide/bonuses.jpg` | `/wiki/guide/bonuses/` |
| `guide/secrets.jpg` | `/wiki/guide/secrets/` |
| `watch.jpg` | `/wiki/watch/` |
| `sources.jpg` | `/wiki/sources/` |

When a page's title or description changes, remake its card with `scripts/og/make.py` (needs Python with Pillow and Chrome): `python scripts/og/make.py . site/img/og`. Without Chrome at hand, start the **Share cards** workflow and download its pictures.
