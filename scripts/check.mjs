// Checks every file in Updated/ against the hard rules in STYLE.md.
// Run from the repo root: node scripts/check.mjs  (or bun scripts/check.mjs)
// Compares keys with Original/ so a line can never go missing or move.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = new URL("..", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const MAX_BYTES = 255;
const LINE = /^\t"([^"]+)"\t\t"([^"]*)"$/;
let errors = 0;
let lines = 0;

const fail = (file, n, msg) => {
  errors++;
  console.log(`${file}:${n}  ${msg}`);
};

function parse(path, file) {
  const raw = readFileSync(path, "utf8");
  const rows = raw.replace(/\r\n/g, "\n").replace(/\n$/, "").split("\n");
  const out = [];
  if (rows[0] !== '"translation"' || rows[1] !== "{" || rows.at(-1) !== "}") {
    fail(file, 1, 'file must start with "translation" and { and end with }');
  }
  rows.slice(2, -1).forEach((row, i) => {
    const m = row.match(LINE);
    if (!m) return fail(file, i + 3, `bad line format: ${row}`);
    out.push({ n: i + 3, key: m[1], value: m[2] });
  });
  return { raw, out };
}

const files = readdirSync(join(root, "Updated")).filter((f) => f.endsWith(".cfg"));
for (const file of files) {
  const upd = parse(join(root, "Updated", file), file);
  const org = parse(join(root, "Original", file), `Original/${file}`);

  const orgKeys = org.out.map((r) => r.key);
  const updKeys = upd.out.map((r) => r.key);
  if (orgKeys.join("\n") !== updKeys.join("\n")) {
    const missing = orgKeys.filter((k) => !updKeys.includes(k));
    const extra = updKeys.filter((k) => !orgKeys.includes(k));
    fail(file, 0, `keys differ from Original (missing: ${missing.join(", ") || "none"}; extra: ${extra.join(", ") || "none"}; or order changed)`);
  }
  const orgByKey = Object.fromEntries(org.out.map((r) => [r.key, r.value]));

  for (const { n, key, value } of upd.out) {
    lines++;
    const before = orgByKey[key];
    if (key === "GAME_TEXT" || key === "GAME_TEXT_TF") {
      if (value !== "MOD") fail(file, n, `${key} must stay "MOD"`);
      continue;
    }
    if (Buffer.byteLength(value, "utf8") > MAX_BYTES) fail(file, n, `too long (${Buffer.byteLength(value)} bytes, max ${MAX_BYTES})`);
    if (/[^\x20-\x7E]/.test(value)) fail(file, n, `non-ASCII character in: ${value}`);
    if (/[–—]/.test(value)) fail(file, n, "em or en dash");
    if (before !== undefined && /^\d+$/.test(before) && value !== before) fail(file, n, "counter digits must not change");
    const binary = (s) => (s.match(/[01]{8,}/) || [""])[0];
    if (before !== undefined && binary(before) && binary(value) !== binary(before)) fail(file, n, "robot language must not change");
    // The text is shown as written, so a doubled %% shows up doubled in game.
    if (value.includes("%%")) fail(file, n, "write % once, not %%");
    const pct = (s) => (s.replace(/%%/g, "%").match(/%/g) || []).length;
    if (before !== undefined && pct(before) !== pct(value)) fail(file, n, `% count changed (${pct(before)} to ${pct(value)})`);
    if (value.trim() !== value || / {2,}/.test(value)) fail(file, n, "extra spaces");
    if (/ [,!?:]| \.(?!\.\.)/.test(value)) fail(file, n, "space before punctuation");
    if (/^[A-Za-z .]+ :/.test(value)) fail(file, n, "no space before the speaker colon");
    if (/!!|\?\?|\.\.\.\.|[^.]\.\.(?!\.)/.test(value)) fail(file, n, "use one ! or ?, and ... not .. or ....");
  }
}

console.log(errors ? `\n${errors} problem(s) in ${files.length} files.` : `OK: ${files.length} files, ${lines} lines.`);
process.exit(errors ? 1 : 0);
