// Builds the review colour schemes from the owner's palettes.
// Each scheme names which palette colour plays which role; every other shade is derived here,
// and a colour is nudged lighter or darker only where text would otherwise fail WCAG AA.
// Writes the scheme blocks into public/css/tokens.css and the list into public/js/scheme.js,
// between the "generated schemes" markers. Run: npm run schemes (then npm run check:contrast)
import { readFileSync, writeFileSync } from "node:fs";

// Palettes as supplied by the owner.
const P = {
  jam: { shadow: "#1a1423", violet: "#372549", porcelain: "#f7f7f2", ivory: "#f9f5e3", tomato: "#cc2936" },
  molten: { black: "#020402", almond: "#f1dac4", pine: "#297373", graphite: "#39393a", orange: "#f44708" },
  earth: { cinnamon: "#b07156", palm: "#768948", rose: "#ab4e68", hunter: "#34623f", evergreen: "#1e2f23" },
  plum: { plum: "#30011e", ivory: "#f2f5ea", rose: "#ab4e68", hunter: "#415d43", evergreen: "#1e2f23" },
};
const W = "#ffffff";

// Roles: band (dark sections), ground (page), accent (links), spark (main button),
// bandAccent (accent on dark sections), text (optional; derived from band otherwise),
// groundLift (lighten a strong page colour toward white), bandShade (deepen a bright band).
const SCHEMES = [
  { group: "Jam", id: "jam-porcelain", name: "Porcelain & Jam",
    band: P.jam.shadow, ground: P.jam.porcelain, accent: P.jam.violet, spark: P.jam.tomato, bandAccent: P.jam.tomato },
  { group: "Jam", id: "jam-violet", name: "Violet Night",
    band: P.jam.violet, ground: P.jam.ivory, accent: P.jam.tomato, spark: P.jam.violet, bandAccent: P.jam.tomato, text: P.jam.shadow },
  { group: "Jam", id: "jam-tomato", name: "Tomato Stage",
    band: P.jam.tomato, ground: P.jam.porcelain, accent: P.jam.violet, spark: P.jam.shadow, bandAccent: P.jam.ivory, text: P.jam.shadow },

  { group: "Molten", id: "molten-black", name: "Black & Molten",
    band: P.molten.black, ground: P.molten.almond, accent: P.molten.pine, spark: P.molten.orange, bandAccent: P.molten.orange, groundLift: 0.55 },
  { group: "Molten", id: "molten-pine", name: "Pine & Almond",
    band: P.molten.pine, ground: P.molten.almond, accent: P.molten.orange, spark: P.molten.graphite, bandAccent: P.molten.almond, text: P.molten.black, groundLift: 0.55, bandShade: 0.12 },
  { group: "Molten", id: "molten-graphite", name: "Graphite & Ember",
    band: P.molten.graphite, ground: P.molten.almond, accent: P.molten.pine, spark: P.molten.orange, bandAccent: P.molten.orange, text: P.molten.black, groundLift: 0.7 },

  { group: "Earth", id: "earth-evergreen", name: "Evergreen & Rose",
    band: P.earth.evergreen, ground: tint(P.earth.palm, 0.09), accent: P.earth.hunter, spark: P.earth.rose, bandAccent: P.earth.cinnamon },
  { group: "Earth", id: "earth-hunter", name: "Hunter & Cinnamon",
    band: P.earth.hunter, ground: tint(P.earth.cinnamon, 0.09), accent: P.earth.rose, spark: P.earth.cinnamon, bandAccent: P.earth.palm, text: P.earth.evergreen },
  { group: "Earth", id: "earth-rose", name: "Rosewood Stage",
    band: P.earth.rose, ground: tint(P.earth.cinnamon, 0.07), accent: P.earth.hunter, spark: P.earth.evergreen, bandAccent: tint(P.earth.palm, 0.25), text: P.earth.evergreen, bandShade: 0.15 },

  { group: "Plum", id: "plum-ivory", name: "Plum & Ivory",
    band: P.plum.plum, ground: P.plum.ivory, accent: P.plum.rose, spark: P.plum.hunter, bandAccent: P.plum.rose },
  { group: "Plum", id: "plum-evergreen", name: "Evergreen & Plum",
    band: P.plum.evergreen, ground: P.plum.ivory, accent: P.plum.plum, spark: P.plum.rose, bandAccent: P.plum.rose },
  { group: "Plum", id: "plum-hunter", name: "Hunter & Rose",
    band: P.plum.hunter, ground: P.plum.ivory, accent: P.plum.rose, spark: P.plum.plum, bandAccent: P.plum.ivory, text: P.plum.evergreen },
];

// ---- colour maths --------------------------------------------------------
function rgb(hex) { return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); }
function hex(c) { return "#" + c.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join(""); }
function mix(a, b, t) { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * t)); }
function tint(c, t) { return mix(W, c, t); }
function lum(h) {
  return rgb(h).map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; })
    .reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
}
function ratio(a, b) { const [h, l] = [lum(a), lum(b)].sort((x, y) => y - x); return (h + 0.05) / (l + 0.05); }

const nudged = [];
// Move fg toward black or white (away from the backgrounds) until it reaches `min` on all of them.
function fit(fg, bgs, min, label) {
  const target = lum(bgs[0]) > 0.25 ? "#000000" : W;
  let out = fg;
  for (let t = 0; t <= 1 && bgs.some((b) => ratio(out, b) < min + 0.05); t += 0.01) out = mix(fg, target, t);
  if (out !== fg && label) nudged.push(`${label}: ${fg} -> ${out}`);
  return out;
}

function build(s) {
  const lift = s.groundLift ?? 0;
  const ground = lift ? mix(s.ground, W, lift) : s.ground;
  const textBase = s.text ?? mix(s.band, "#000000", 0.35);
  const text = fit(textBase, [ground], 12, null);
  const g = {
    ground,
    "ground-950": lift ? s.ground : mix(ground, text, 0.06),
    "ground-850": mix(ground, W, 0.5),
    "ground-800": mix(ground, W, 0.85),
    "ground-700": mix(ground, text, 0.045),
  };
  const lights = Object.values(g);
  const darkestGround = lights.reduce((a, b) => (lum(a) < lum(b) ? a : b));
  const panel = mix(ground, text, 0.13);
  const t = {
    ...g,
    panel,
    "panel-700": mix(ground, text, 0.18),
    "panel-400": mix(ground, text, 0.08),
    "panel-200": fit(mix(ground, text, 0.45), [ground, g["ground-800"], darkestGround], 3, null),
    text,
    "text-muted": fit(mix(text, ground, 0.25), [...lights, panel], 4.5, null),
    "text-subtle": fit(mix(text, ground, 0.4), lights, 4.5, null),
  };
  const accent = fit(s.accent, [...lights, text === s.accent ? W : W], 4.5, `${s.name} links`);
  t.accent = accent;
  t["accent-hover"] = mix(accent, "#000000", 0.22);
  t["accent-pressed"] = mix(accent, "#000000", 0.15);
  const spark = fit(s.spark, lights, 4.5, `${s.name} button`);
  t.spark = spark;
  t["spark-hover"] = mix(spark, "#000000", 0.18);
  t["spark-pressed"] = mix(spark, "#000000", 0.28);
  t.danger = fit("#9e1f2c", lights, 4.5, null);
  t.success = fit("#2d6a3c", lights, 4.5, null);

  const onBand = ground;
  // bandShade deepens a bright band a little so its accent colour can still be read on it.
  const band = s.bandShade ? mix(s.band, "#000000", s.bandShade) : s.band;
  // The band must carry light text; darken it only if it cannot.
  const bandFit = ratio(onBand, band) >= 4.55 ? band : fit(band, [onBand], 4.5, `${s.name} band`);
  const band2 = mix(bandFit, onBand, 0.07);
  t.band = bandFit;
  t["band-2"] = band2;
  t["band-line"] = mix(bandFit, onBand, 0.2);
  t["on-band"] = fit(onBand, [bandFit, band2], 4.5, null);
  t["on-band-muted"] = fit(mix(onBand, bandFit, 0.3), [bandFit, band2], 4.5, null);
  t["band-accent"] = fit(s.bandAccent, [bandFit, band2], 4.5, `${s.name} band accent`);
  return t;
}

const blocks = [];
const list = [];
for (const s of SCHEMES) {
  const t = build(s);
  blocks.push(`/* ${s.group}: ${s.name} */\n:root[data-scheme="${s.id}"] {\n${Object.entries(t).map(([k, v]) => `  --${k}: ${v};`).join("\n")}\n}`);
  list.push({ id: s.id, group: s.group, name: s.name, swatch: [t.band, t.ground, t.spark, t["band-accent"]] });
}

function inject(file, start, end, body) {
  const src = readFileSync(file, "utf8");
  const esc = (x) => x.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
  const re = new RegExp(`(${esc(start)})[\\s\\S]*?(${esc(end)})`);
  if (!re.test(src)) throw new Error(`Markers missing in ${file}`);
  writeFileSync(file, src.replace(re, `$1\n${body}\n$2`));
}
inject("public/css/tokens.css", "/* ---- generated schemes: start (npm run schemes) ---- */", "/* ---- generated schemes: end ---- */", blocks.join("\n\n"));
inject("public/js/scheme.js", "// ---- generated schemes: start (npm run schemes)", "    // ---- generated schemes: end",
  list.map((x) => `    ${JSON.stringify(x)},`).join("\n"));
console.log(`${SCHEMES.length} schemes written.`);
if (nudged.length) console.log("Adjusted for contrast:\n  " + nudged.join("\n  "));
