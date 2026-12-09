// Turns the originals in source-media/ into web images in public/img/:
// AVIF, WebP, and JPEG at several widths. Run after adding or replacing a photo:
//   npm run images
// Output names are stable (name-width.ext), so replacing a source file and re-running
// updates the site without touching any HTML.

import sharp from "sharp";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const OUT = `${root}public/img/`;
const WIDTHS = [480, 800, 1200, 1600];

// name: output base name · src: file in source-media/ · widths: optional override
const IMAGES = [
  { name: "headshot", src: "photos/headshot.jpg" },
  { name: "singing-front", src: "photos/singing-front.jpg" },
  { name: "rehearsal", src: "photos/rehearsal.jpg" },
  { name: "conducting-profile", src: "photos/conducting-profile.jpg" },
  { name: "conducting-choir", src: "photos/conducting-choir.jpg", widths: [800, 1200, 1600, 2000] },
  { name: "singing-pews", src: "photos/singing-pews.jpg" },
  { name: "portrait-bw", src: "photos/portrait-bw.jpg" },
  { name: "conducting-suit", src: "photos/conducting-suit.jpg" },
  { name: "site-esmee-peets", src: "sites/esmee-peets.png", widths: [480, 800, 1200] },
  { name: "site-madox-terrell", src: "sites/madox-terrell.png", widths: [480, 800, 1200] },
  { name: "site-paige-robinson", src: "sites/paige-robinson.png", widths: [480, 800, 1200] },
  // Package examples on /commissions: full-length page screenshots from `npm run site-shots`.
  ...["artist-bio-home", "artist-bio-about", "artist-bio-photos", "artist-bio-contact",
    "portfolio-home", "portfolio-work", "portfolio-store", "portfolio-about",
    "studio-home", "studio-compositions", "studio-score", "studio-teaching",
  ].map((n) => ({ name: `example-${n}`, src: `sites/examples/${n}.png`, widths: [640, 1100] })),
  { name: "piano-hands", src: "photos/piano-hands.jpg", widths: [800, 1200, 1600, 2000] },
  { name: "choir-strings", src: "gallery/photo-1.jpg" },
  { name: "singing-folder", src: "gallery/photo-2.jpg" },
  { name: "singing-warm", src: "gallery/photo-3.jpg" },
  { name: "conducting", src: "gallery/photo-4.jpg" },
  { name: "choir-stage", src: "gallery/photo-5.jpg" },
  { name: "choir-bw", src: "gallery/photo-6.jpg", widths: [480, 800, 1200, 1400, 2000] },
  { name: "score-when-i-am-dead", src: "covers/when-i-am-dead.jpg", widths: [480, 800, 1200] },
  { name: "score-golden-sunset", src: "covers/golden-sunset.jpg", widths: [480, 800, 1200] },
  { name: "score-sorrowing-of-winds", src: "covers/sorrowing-of-winds.png", widths: [480, 800, 1200] },
  { name: "score-in-flanders-fields", src: "covers/in-flanders-fields.png", widths: [480, 800, 1200] },
  { name: "teach-ch01", src: "teaching/ch01.png", widths: [400, 800] },
  { name: "teach-ch08", src: "teaching/ch08.png", widths: [400, 800] },
  { name: "teach-ch15", src: "teaching/ch15.png", widths: [400, 800] },
];

mkdirSync(OUT, { recursive: true });

for (const image of IMAGES) {
  const input = sharp(`${root}source-media/${image.src}`).rotate();
  const { width, height } = await input.metadata();
  const widths = (image.widths || WIDTHS).filter((w) => w <= width);
  if (!widths.includes(width) && widths.length < (image.widths || WIDTHS).length) widths.push(width);

  for (const w of widths) {
    const resized = input.clone().resize({ width: w, withoutEnlargement: true });
    await Promise.all([
      resized.clone().avif({ quality: 50, effort: 6 }).toFile(`${OUT}${image.name}-${w}.avif`),
      resized.clone().webp({ quality: 74 }).toFile(`${OUT}${image.name}-${w}.webp`),
      resized.clone().jpeg({ quality: 78, mozjpeg: true, progressive: true }).toFile(`${OUT}${image.name}-${w}.jpg`),
    ]);
  }
  console.log(`${image.name}: ${width}×${height} → widths ${widths.join(", ")}`);
}
