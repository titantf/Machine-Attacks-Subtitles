"""Share cards (1200x630) for ma.titan.tf, in the landing page's own look.

Night wall of the episode shots, the riveted steel plate, Tektur titles,
the hazard strip. Copy comes from each page's own title and description.
Usage: python make.py <repo> <out_dir>
"""
import html
import json
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image

REPO = Path(sys.argv[1]).resolve()
OUT = Path(sys.argv[2]).resolve()
SITE = REPO / "site"
DOCS = REPO / "wiki" / "content" / "docs"
WORK = Path(tempfile.gettempdir()) / "ma-og-build"
CHROME = os.environ.get("CHROME", r"C:\Program Files\Google\Chrome\Application\chrome.exe")
PROFILE = Path(tempfile.gettempdir()) / "ma-og-chrome"

EPS = ["ep1", "ep2", "ep3", "ep4", "ep5", "ep6", "ep7", "ep8", "ep9", "ep10", "ep10b", "ep11",
       "ep12", "ep12b1", "ep13", "ep14", "ep15", "ep16", "ep16b", "ep12b2", "ep12b3"]


def front(path):
    text = path.read_text(encoding="utf-8")
    meta = {}
    for key in ("title", "description"):
        m = re.search(rf"^{key}:\s*(.+)$", text, re.M)
        if m:
            meta[key] = m.group(1).strip().strip('"')
    art = re.search(r'art="([^"]+)"', text)
    meta["art"] = art.group(1) if art else None
    return meta


def img(name):
    return (SITE / "img" / f"{name}.webp").as_uri()


def split_title(title):
    """Two lines like the hero: steel on top, olive below, balanced."""
    words = title.split()
    if len(words) == 1:
        return [title], []
    best = None
    for i in range(1, len(words)):
        a, b = " ".join(words[:i]), " ".join(words[i:])
        score = max(len(a), len(b))
        if best is None or score < best[0]:
            best = (score, a, b)
    return [best[1]], [best[2]]


CSS = """
@font-face { font-family: "Tektur"; src: url("FONTS/Tektur-Variable.woff2") format("woff2"); font-weight: 400 900; font-stretch: 75% 100%; }
@font-face { font-family: "Hanken Grotesk"; src: url("FONTS/HankenGrotesk-Variable.woff2") format("woff2"); font-weight: 100 900; }
* { box-sizing: border-box; margin: 0; }
html, body { width: 1200px; height: 630px; overflow: hidden; background: #101114; }
body { position: relative; font: 400 22px/1.45 "Hanken Grotesk", sans-serif; color: #f3ece0; -webkit-font-smoothing: antialiased; }
.wall { position: absolute; inset: -18% -12% -18% -12%; rotate: -6deg; display: flex; flex-direction: column; justify-content: center; gap: 14px; }
.strip { display: flex; gap: 14px; }
.strip img { width: 300px; aspect-ratio: 416 / 236; object-fit: cover; border-radius: 3px; flex: none; }
.r2 { margin-left: -170px; } .r3 { margin-left: -80px; } .r4 { margin-left: -230px; }
.shade { position: absolute; inset: 0; background:
  linear-gradient(90deg, rgba(16,17,20,.92) 0%, rgba(16,17,20,.72) 42%, rgba(16,17,20,.30) 72%, rgba(16,17,20,.42) 100%),
  linear-gradient(180deg, rgba(16,17,20,.10) 0%, rgba(16,17,20,.55) 100%); }
.calm .shade { background:
  linear-gradient(90deg, rgba(16,17,20,.94) 0%, rgba(16,17,20,.82) 50%, rgba(16,17,20,.62) 100%); }
.plate { position: absolute; left: 56px; top: 50%; translate: 0 -54%; width: 640px; padding: 40px 44px 42px; border-radius: 6px;
  background: repeating-linear-gradient(90deg, rgba(255,255,255,.035) 0 1px, transparent 1px 4px), linear-gradient(160deg, #545d66 0%, #2f353b 42%, #262b30 62%, #3b434b 100%);
  box-shadow: inset 0 2px 0 rgba(255,255,255,.16), inset 0 -3px 0 rgba(0,0,0,.35), 0 30px 60px -24px rgba(0,0,0,.95); }
.home .plate { width: 660px; }
.rivet { position: absolute; width: 14px; height: 14px; border-radius: 50%; background: radial-gradient(circle at 35% 30%, #f1f4f6 0 18%, #9aa4ad 38%, #4b535b 72%, #2a2f34 100%); box-shadow: 0 1px 2px rgba(0,0,0,.6); }
.tl { top: 12px; left: 12px; } .tr { top: 12px; right: 12px; } .bl { bottom: 12px; left: 12px; } .br { bottom: 12px; right: 12px; }
.logo { display: block; height: 42px; width: auto; margin-bottom: 20px; }
.kicker { display: inline-block; font: 700 16px/1.2 "Tektur", sans-serif; letter-spacing: .08em; text-transform: uppercase; color: #fff; background: #b8383b; padding: 7px 11px 6px; border-radius: 2px; margin-bottom: 18px; }
h1 { font-family: "Tektur", sans-serif; font-weight: 900; line-height: .9; letter-spacing: -.01em; text-transform: uppercase; margin-bottom: 20px; }
h1 span { display: block; white-space: nowrap; width: max-content; }
.steel { background: linear-gradient(180deg, #ffffff 0%, #e1e8ee 38%, #8d9aa6 52%, #c9d3db 70%, #f4f7f9 100%); -webkit-background-clip: text; background-clip: text; color: transparent; filter: drop-shadow(0 0 14px rgba(111,211,255,.5)) drop-shadow(0 3px 0 #1a1d21); }
.att { background: linear-gradient(180deg, #dbe684 0%, #a7b740 45%, #7b8a22 58%, #95a534 100%); -webkit-background-clip: text; background-clip: text; color: transparent; filter: drop-shadow(0 3px 0 #1a1d21); }
p.line { color: #e3dccf; max-width: 552px; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
.feature { position: absolute; right: 40px; top: 50%; translate: 0 -56%; width: 430px; height: 470px; }
.feature img { position: absolute; border-radius: 3px; filter: drop-shadow(0 18px 22px rgba(0,0,0,.55)); }
.url { position: absolute; right: 40px; bottom: 30px; font: 600 20px/1 "Tektur", sans-serif; letter-spacing: .04em; color: #c9c0b2; text-transform: lowercase; }
.hazard { position: absolute; left: 0; right: 0; bottom: 0; height: 14px; background: repeating-linear-gradient(-45deg, #f2b632 0 16px, #16171a 16px 32px); }
"""

FIT = """
<script>
document.fonts.ready.then(() => {
  const h = document.querySelector('h1'), max = 552;
  let size = parseFloat(h.dataset.size);
  const widest = () => Math.max(...[...h.querySelectorAll('span')].map(s => s.getBoundingClientRect().width));
  h.style.fontSize = size + 'px';
  while (widest() > max && size > 40) { size -= 2; h.style.fontSize = size + 'px'; }
  const p = document.querySelector('p.line');
  let ps = 22;
  while (p && p.scrollHeight > p.clientHeight + 1 && ps > 18) { ps -= 1; p.style.fontSize = ps + 'px'; }
  document.body.dataset.ready = '1';
});
</script>
"""


def wall(seed=0):
    order = EPS[seed % len(EPS):] + EPS[:seed % len(EPS)]
    rows = []
    for r in range(4):
        pick = [order[(r * 5 + i) % len(order)] for i in range(7)]
        imgs = "".join(f'<img src="{img(n)}" alt="">' for n in pick)
        rows.append(f'<div class="strip r{r + 1}">{imgs}</div>')
    return f'<div class="wall">{"".join(rows)}</div><div class="shade"></div>'


def feature(kind, names):
    """Real game art on the right, at or near its own size (no blow-ups)."""
    if not names:
        return ""
    parts = []
    if kind == "shot":  # one episode screenshot, 416x236 shown at 430 wide; a square one smaller, clear of the address
        w, h = Image.open(SITE / "img" / f"{names[0]}.webp").size
        size = "width:370px;top:50px;left:50px" if h > w * 0.8 else "width:430px;top:120px;left:0"
        parts.append(f'<img src="{img(names[0])}" alt="" style="{size};rotate:3deg">')
        if len(names) > 1:
            parts.append(f'<img src="{img(names[1])}" alt="" style="width:300px;top:262px;left:-6px;rotate:-4deg">')
    elif kind == "video":  # two 960x540 thumbnails
        parts.append(f'<img src="{img(names[0])}" alt="" style="width:370px;top:28px;left:50px;rotate:-3deg">')
        parts.append(f'<img src="{img(names[1])}" alt="" style="width:370px;top:252px;left:0;rotate:3deg">')
    elif kind == "portraits":  # 480x640 reaper renders
        spots = [("left:-10px;top:70px;rotate:-5deg", 220), ("left:200px;top:40px;rotate:4deg", 240)]
        if len(names) > 2:
            spots = [("left:-30px;top:110px;rotate:-6deg", 190), ("left:120px;top:40px;rotate:0deg", 220), ("left:270px;top:110px;rotate:6deg", 190)]
        for n, (pos, w) in zip(names, spots):
            parts.append(f'<img src="{img(n)}" alt="" style="width:{w}px;{pos}">')
    elif kind == "signs":  # in-game sign art, square
        spots = [("left:10px;top:40px;rotate:-5deg", 300), ("left:150px;top:200px;rotate:4deg", 260)]
        for n, (pos, w) in zip(names, spots):
            parts.append(f'<img src="{img(n)}" alt="" style="width:{w}px;{pos};border-radius:2px">')
    elif kind == "classes":  # nine 160px class portraits in a 3x3 board
        for i, n in enumerate(names):
            x, y = (i % 3) * 140 + 10, (i // 3) * 140 + 30
            parts.append(f'<img src="{img(n)}" alt="" style="width:128px;left:{x}px;top:{y}px">')
    return f'<div class="feature">{"".join(parts)}</div>'


def card(slug, kicker, title, line, *, home=False, art=None, seed=0, size=None):
    top, bottom = (["Machine"], ["Attacks"]) if home else split_title(title)
    spans = "".join(f'<span class="steel">{html.escape(t)}</span>' for t in top)
    spans += "".join(f'<span class="att">{html.escape(t)}</span>' for t in bottom)
    logo = "" if home else f'<img class="logo" src="{img("logo")}" alt="">'
    kind, names = art or (None, None)
    body_class = "home" if home else ("calm" if kind else "")
    page = f"""<!doctype html><html><head><meta charset="utf-8"><style>{CSS.replace("FONTS", (SITE / "fonts").as_uri())}</style></head>
<body class="{body_class}">{wall(seed)}{feature(kind, names)}
<div class="plate"><i class="rivet tl"></i><i class="rivet tr"></i><i class="rivet bl"></i><i class="rivet br"></i>
{logo}<div class="kicker">{html.escape(kicker)}</div>
<h1 data-size="{size or (112 if home else 84)}">{spans}</h1>
<p class="line">{html.escape(line)}</p></div>
<div class="url">ma.titan.tf</div><div class="hazard"></div>{FIT}</body></html>"""
    WORK.mkdir(parents=True, exist_ok=True)
    src = WORK / f"{slug.replace('/', '__')}.html"
    src.write_text(page, encoding="utf-8")
    return slug, src


def render(slug, src):
    png = WORK / f"{slug.replace('/', '__')}.png"
    subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
                    f"--user-data-dir={PROFILE}", "--allow-file-access-from-files", "--window-size=1200,630",
                    "--virtual-time-budget=4000", "--run-all-compositor-stages-before-draw",
                    f"--screenshot={png}", src.as_uri()], check=True, capture_output=True, timeout=120)
    out = OUT / f"{slug}.jpg"
    out.parent.mkdir(parents=True, exist_ok=True)
    Image.open(png).convert("RGB").crop((0, 0, 1200, 630)).save(out, "JPEG", quality=86, optimize=True, progressive=True)
    return out


def main():
    jobs = []
    jobs.append(card("home", "A Mann vs. Machine campaign by redmyclan", "Machine Attacks",
                     "21 maps, nine Reapers, one long fight to Gray Mann.", home=True))
    w = front(DOCS / "index.mdx")
    jobs.append(card("wiki", "Wiki", "Machine Attacks Wiki", w["description"], art=("shot", ["ep14"]), seed=3, size=72))
    e = front(DOCS / "episodes" / "index.mdx")
    jobs.append(card("episodes", "Wiki · Episodes", e["title"], e["description"], seed=7))

    for f in sorted((DOCS / "episodes").glob("ep*.mdx")):
        m = front(f)
        no, name = m["title"].split(":", 1)
        art = m["art"] or f.stem
        extra = {"ep12b": ["ep12b1", "ep12b2"], "ep10": ["ep10", "ep10b"]}.get(f.stem, [art])
        jobs.append(card(f"episodes/{f.stem}", no.strip(), name.strip(), m["description"],
                         art=("shot", extra), seed=EPS.index(art) if art in EPS else 0))

    robot_art = {
        "reapers": ("portraits", ["reapers/metalgen", "reapers/spencer", "reapers/duvada"]),
        "bosses": ("portraits", ["reapers/titan", "reapers/giantsoldier"]),
        "common-robots": ("shot", ["ep8", "ep11"]),
    }
    for stem, art in robot_art.items():
        page = DOCS / "robots" / f"{stem}.mdx"
        m = front(page if page.exists() else DOCS / "robots" / stem / "index.mdx")
        jobs.append(card(f"robots/{stem}", "Wiki · Robots", m["title"], m["description"], art=art, seed=5))

    classes = [f"class-{c}" for c in ["scout", "soldier", "pyro", "demoman", "heavy", "engineer", "medic", "sniper", "spy"]]
    guide_art = {
        "getting-started": ("signs", ["sign-premium", "sign-restart"]),
        "beat-the-campaign": ("shot", ["ep16b", "ep15"]),
        "classes": ("classes", classes),
        "bonuses": ("signs", ["sign-room", "sign-zone-b"]),
        "secrets": ("signs", ["sign-elevator", "sign-coma"]),
    }
    for stem, art in guide_art.items():
        m = front(DOCS / "guide" / f"{stem}.mdx")
        jobs.append(card(f"guide/{stem}", "Wiki · Guide", m["title"], m["description"], art=art, seed=9))

    m = front(DOCS / "watch.mdx")
    jobs.append(card("watch", "Wiki", m["title"], m["description"], art=("video", ["watch-soggy", "watch-volette"]), seed=11))
    m = front(DOCS / "sources.mdx")
    jobs.append(card("sources", "Wiki", m["title"], m["description"], seed=13))

    made = [str(render(slug, src).relative_to(OUT)).replace("\\", "/") for slug, src in jobs]
    print(json.dumps(made, indent=1))


if __name__ == "__main__":
    main()
