// Finds robot textures whose colour was wiped where the alpha is 0, and puts the game's colour back.
//
// TF2 keeps paint/team-tint masks and phong masks in a texture's alpha. A WebP encoder run without
// "exact" treats alpha 0 as see-through and blacks out the colour there, so the Cow Mangler, hats and
// more came out black. This takes the same texture from Hype's converted items
// (https://hype.titan.tf/assets/tf/<model>.glb, BLU ones from /assets/tf/skins/), checks it is the same
// picture (same alpha, same colour where ours still has colour) and swaps the bytes in.
// Textures that are black in the game too are left alone.
//
//   node scripts/robots/fix-textures.mjs site/models --items-game <tf>/scripts/items/items_game.txt [--local <png dir>] [--fix]
//
// Needs @gltf-transform/core, @gltf-transform/extensions, meshoptimizer and sharp (install them outside the repo).
// --local: PNGs named after a material (from the game's VTFs) for models Hype has no copy of.
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";
import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";

const dir = process.argv[2];
const fix = process.argv.includes("--fix");
const cacheDir = (() => { const i = process.argv.indexOf("--cache"); return i > 0 ? process.argv[i + 1] : "/tmp/hype-items"; })();
fs.mkdirSync(cacheDir, { recursive: true });
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });

function walk(d) { return fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith(".glb") ? [path.join(d, e.name)] : []); }

async function rgbDiff(a, b) {
  const A = await sharp(a).ensureAlpha().raw().toBuffer(); const B = await sharp(b).ensureAlpha().raw().toBuffer();
  if (A.length !== B.length) return null;
  let d = 0, n = 0; for (let i = 0; i < A.length; i += 4) if (A[i + 3] > 100) { d += Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]); n++; }
  return n ? d / n / 3 : null;
}
async function stats(buf) {
  const { data, info } = await sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let n0 = 0, s0 = 0, n = info.width * info.height, hasA = false;
  for (let i = 0; i < data.length; i += 4) { if (data[i + 3] < 255) hasA = true; if (data[i + 3] === 0) { n0++; s0 += data[i] + data[i + 1] + data[i + 2]; } }
  return { w: info.width, h: info.height, hasA, zeroShare: n0 / n, rgbUnderZero: n0 ? s0 / n0 / 3 : null, alpha: data.filter((_, i) => i % 4 === 3) };
}

// Hype converts each TF2 model to /assets/tf/<model path>.glb. A material path's model is usually
// <material dir>/<dir name> or the material path itself.
const hypeCache = new Map();
const classes = ["scout", "soldier", "pyro", "demo", "demoman", "heavy", "engineer", "medic", "sniper", "spy"];
const itemsGame = (() => { const i = process.argv.indexOf("--items-game"); return i > 0 ? fs.readFileSync(process.argv[i + 1], "utf8") : ""; })();
const allModels = [...new Set([...itemsGame.matchAll(/"(models\/[^"]+?)\.mdl"/gi)].flatMap(([, m]) => {
  m = m.toLowerCase().replaceAll("\\", "/");
  return m.includes("%s") ? classes.map((c) => m.replaceAll("%s", c)) : [m];
}).concat(["models/bots/merasmus/merasmus"]))];
async function hypeTexture(matName) {
  const parts = matName.split("/");
  const dirName = parts[parts.length - 2];
  const matDir = parts.slice(0, -1).join("/");
  const base = parts[parts.length - 1];
  // models in the material's folder, or whose path starts with the (maybe cut) material path
  const stem = base.replace(/_(red|blue)$/, "");
  const related = parts.length === 1 ? allModels.filter((m) => m.split("/").pop().startsWith(stem)).slice(0, 25) : allModels.filter((m) => m.startsWith(matName) || m.startsWith(matDir + "/" + base.slice(0, 8)) || (m.startsWith(matDir.slice(0, -2)) && parts.length > 4)).slice(0, 25);
  const per = (f) => classes.map(f);
  const hints = {
    "models/workshop/player/items/all_class/jul13_macho_mann_glasses": per((c) => `models/workshop/player/items/all_class/jul13_macho_mann_glasses/jul13_macho_mann_glasses_${c}`),
    "models/player/items/all_class/skull_horn_b": per((c) => `models/player/items/${c}/skull_horns_b`),
    "models/player/items/all_class/headsplitter": per((c) => `models/player/items/all_class/headsplitter_${c}`),
    "models/player/items/all_class/mannco_online": per((c) => `models/player/items/${c}/${c}_cap_online`),
    sombrero_red: ["models/player/items/pyro/fiesta_sombrero", "models/player/items/demo/demo_fiesta_sombrero"],
    "models/weapons/c_items/c_proto_medigun": ["models/weapons/c_models/c_proto_medigun/c_proto_medigun", "models/weapons/c_models/c_medigun/c_medigun"],
  };
  const guesses = [...new Set([...(hints[matName] || []), [...parts.slice(0, -1), dirName].join("/"), matName, matName.replace(/_(red|blue)$/, ""), ...related])];
  for (const g of guesses) {
    const file = path.join(cacheDir, g.replaceAll("/", "__") + ".glb");
    if (!fs.existsSync(file)) {
      const r = await fetch(`https://hype.titan.tf/assets/tf/${g}.glb`);
      if (!r.ok) { fs.writeFileSync(file, ""); continue; }
      fs.writeFileSync(file, Buffer.from(await r.arrayBuffer()));
    }
    if (fs.statSync(file).size === 0) continue;
    if (!hypeCache.has(file)) hypeCache.set(file, await io.read(file));
    const doc = hypeCache.get(file);
    const m = doc.getRoot().listMaterials().find((x) => x.getName() === matName);
    const t = m?.getBaseColorTexture();
    if (t) return { tex: t, from: g };
  }
  return null;
}

const bluIndex = await (await fetch("https://hype.titan.tf/assets/tf/skins/blu.json")).json();
async function bluTexture(matName) {
  const key = matName.includes("/") ? matName : Object.keys(bluIndex.materials).find((k) => k.endsWith("/" + matName));
  const e = bluIndex.materials?.[key];
  if (!e?.map) return null;
  const file = path.join(cacheDir, "skin__" + e.map.replaceAll("/", "__") + ".webp");
  if (!fs.existsSync(file)) {
    const r = await fetch(`https://hype.titan.tf/assets/tf/skins/${e.map}.webp`);
    fs.writeFileSync(file, r.ok ? Buffer.from(await r.arrayBuffer()) : "");
  }
  if (fs.statSync(file).size === 0) return null;
  return { image: new Uint8Array(fs.readFileSync(file)), mime: "image/webp", from: "skins/" + e.map };
}

let bad = 0, fixed = 0, dark = [], unfixable = [];
for (const f of walk(dir).sort()) {
  const doc = await io.read(f);
  let changed = false;
  for (const m of doc.getRoot().listMaterials()) {
    const t = m.getBaseColorTexture();
    if (!t) continue;
    const mine = Buffer.from(t.getImage());
    const s = await stats(mine);
    if (!s.hasA || s.zeroShare < 0.05 || s.rgbUnderZero > 8) continue;
    const ex = m.getExtras() || {};
    const kind = ex.rn_mask ? "mask" : ex.rn_alpha ? "see-through:" + ex.rn_alpha : m.getAlphaMode() !== "OPAQUE" ? "alphaMode:" + m.getAlphaMode() : "alpha-unused";
    bad++;
    const rel = path.relative(dir, f);
    const cands = [];
    const h = await hypeTexture(m.getName());
    if (h) cands.push({ image: h.tex.getImage(), mime: h.tex.getMimeType(), from: h.from });
    const b = await bluTexture(m.getName());
    if (b) cands.push(b);
    // a texture taken from the game files (PNG named after the material), for models Hype has no copy of.
    // Only for alpha-unused materials: their alpha is dropped, so the WebP cannot wipe colour again.
    const localDir = (() => { const i = process.argv.indexOf("--local"); return i > 0 ? process.argv[i + 1] : null; })();
    const lp = localDir && path.join(localDir, m.getName().split("/").pop() + ".png");
    if (lp && kind === "alpha-unused" && fs.existsSync(lp)) {
      const img = await sharp(lp).resize(s.w, s.h, { kernel: "lanczos3" }).removeAlpha().webp({ quality: 90 }).toBuffer();
      cands.push({ image: new Uint8Array(img), mime: "image/webp", from: "game " + path.basename(lp) });
    }
    const notes = [];
    let pick = null, sourceDark = false;
    for (const c of cands) {
      const buf = Buffer.from(c.image);
      const cs = await stats(buf);
      if (cs.w !== s.w || cs.h !== s.h) { notes.push(`${c.from} size ${cs.w}x${cs.h}`); continue; }
      let ad = 0; for (let i = 0; i < s.alpha.length; i++) ad += Math.abs(s.alpha[i] - cs.alpha[i]); ad /= s.alpha.length;
      const rd = await rgbDiff(mine, buf);
      // colour where the candidate is fully see-through/masked, i.e. what we would get back
      let back = cs.rgbUnderZero;
      if (back === null) { // candidate has no alpha: measure its colour where ours is 0
        const C = await sharp(buf).ensureAlpha().raw().toBuffer(); let sum = 0, n = 0;
        for (let i = 0; i < s.alpha.length; i++) if (s.alpha[i] === 0) { sum += C[i * 4] + C[i * 4 + 1] + C[i * 4 + 2]; n++; }
        back = n ? sum / n / 3 : 0;
      }
      notes.push(`${c.from} alphaDiff=${ad.toFixed(1)} rgbDiff=${rd?.toFixed(1)} back=${back.toFixed(0)}`);
      const alphaOk = kind === "alpha-unused" || ad < 6;
      // no opaque pixels left to compare colour: an exact alpha match has to do
      const rgbOk = rd === null ? ad < 1 : rd < 12;
      if (alphaOk && rgbOk) {
        if (back > 8) { pick = c; break; }
        sourceDark = true;
      }
    }
    let status;
    if (pick) {
      if (fix) { t.setImage(pick.image).setMimeType(pick.mime); changed = true; fixed++; status = "FIXED " + pick.from; }
      else status = "fixable " + pick.from;
    } else if (sourceDark) { status = "ok (dark in the game texture too)"; dark.push(`${rel} ${m.getName()}`); }
    else { status = cands.length ? "no matching source" : "no hype source"; unfixable.push(`${rel} ${m.getName()} ${kind} | ${notes.join(" ; ")}`); }
    console.log(`${rel}\t${m.getName()}\t${kind}\tzero=${(s.zeroShare * 100).toFixed(0)}%\trgb=${s.rgbUnderZero.toFixed(1)}\t${status}\t${notes.join(" ; ")}`);
  }
  if (changed) await io.write(f, doc);
}
console.log(`\nbad textures: ${bad}, ${fix ? "fixed" : "fixable"}: ${fix ? fixed : bad - dark.length - unfixable.length}, dark in source: ${dark.length}, unfixable: ${unfixable.length}`);
for (const u of unfixable) console.log("UNFIXABLE " + u);
