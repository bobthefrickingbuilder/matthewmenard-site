// Full-length screenshots of client sites for the package examples on /commissions.
//   npm run site-shots            then   npm run images
// Opens each page in headless Microsoft Edge (or Chrome) at 1440 wide, with reduced motion
// on so scroll-in animations show everything, scrolls once to load lazy images, and saves
// a PNG to source-media/sites/examples/. Change the pages in SHOTS below.

import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const OUT = join(root, "source-media/sites/examples");
const WIDTH = 1440;
const VIEW_HEIGHT = 900;
const MAX_HEIGHT = 7000; // CSS pixels; very long pages are cut off here.

// file: output name (without .png) · url: page to capture
export const SHOTS = [
  { file: "artist-bio-home", url: "https://paigerobinson.ca/home.html" },
  { file: "artist-bio-about", url: "https://paigerobinson.ca/about.html" },
  { file: "artist-bio-photos", url: "https://paigerobinson.ca/photos.html" },
  { file: "artist-bio-contact", url: "https://paigerobinson.ca/contact.html" },
  { file: "portfolio-home", url: "https://esmeepeets.com/" },
  { file: "portfolio-work", url: "https://esmeepeets.com/work/" },
  { file: "portfolio-store", url: "https://esmeepeets.com/store/" },
  { file: "portfolio-about", url: "https://esmeepeets.com/about/" },
  { file: "studio-home", url: "https://www.matthewmenardmusic.com/" },
  { file: "studio-compositions", url: "https://www.matthewmenardmusic.com/compositions" },
  { file: "studio-score", url: "https://www.matthewmenardmusic.com/compositions/when-i-am-dead" },
  { file: "studio-teaching", url: "https://www.matthewmenardmusic.com/teaching" },
];

const BROWSERS = [
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const exe = BROWSERS.find(existsSync);
  if (!exe) throw new Error("No Edge or Chrome found. Add its path to BROWSERS in scripts/site-shots.mjs.");
  mkdirSync(OUT, { recursive: true });

  const profile = mkdtempSync(join(tmpdir(), "site-shots-"));
  const port = 9300 + Math.floor(Math.random() * 500);
  const browser = spawn(exe, [
    "--headless=new", "--disable-gpu", "--hide-scrollbars", "--no-first-run",
    "--force-prefers-reduced-motion", `--remote-debugging-port=${port}`,
    `--user-data-dir=${profile}`, `--window-size=${WIDTH},${VIEW_HEIGHT}`, "about:blank",
  ], { stdio: "ignore" });

  try {
    let target;
    for (let i = 0; i < 50 && !target; i++) {
      await sleep(200);
      target = await fetch(`http://127.0.0.1:${port}/json`).then((r) => r.json())
        .then((list) => list.find((t) => t.type === "page")).catch(() => undefined);
    }
    if (!target) throw new Error("The browser did not start.");

    const ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((ok, fail) => { ws.onopen = ok; ws.onerror = fail; });
    let id = 0;
    const pending = new Map();
    const waiters = [];
    ws.onmessage = ({ data }) => {
      const msg = JSON.parse(data);
      if (msg.id && pending.has(msg.id)) {
        const { ok, fail } = pending.get(msg.id);
        pending.delete(msg.id);
        msg.error ? fail(new Error(msg.error.message)) : ok(msg.result);
      } else if (msg.method) {
        for (const w of [...waiters]) if (w.method === msg.method) { waiters.splice(waiters.indexOf(w), 1); w.ok(); }
      }
    };
    const send = (method, params = {}) => new Promise((ok, fail) => {
      pending.set(++id, { ok, fail });
      ws.send(JSON.stringify({ id, method, params }));
    });
    const once = (method, ms) => Promise.race([
      new Promise((ok) => waiters.push({ method, ok })), sleep(ms),
    ]);
    const run = (expression) => send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true })
      .then((r) => r.result.value);

    await send("Page.enable");
    await send("Emulation.setDeviceMetricsOverride", { width: WIDTH, height: VIEW_HEIGHT, deviceScaleFactor: 1, mobile: false });
    await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });

    for (const shot of SHOTS) {
      const loaded = once("Page.loadEventFired", 20000);
      await send("Page.navigate", { url: shot.url });
      await loaded;
      await sleep(1500);
      // Scroll down and back so lazy images load and anything waiting to be scrolled to shows.
      await run(`(async () => {
        const step = innerHeight * 0.7;
        for (let y = 0; y < Math.min(document.documentElement.scrollHeight, ${MAX_HEIGHT}); y += step) {
          scrollTo(0, y); await new Promise((r) => setTimeout(r, 120));
        }
        scrollTo(0, 0);
        await Promise.all([...document.images].filter((i) => !i.complete)
          .map((i) => new Promise((r) => { i.onload = i.onerror = r; setTimeout(r, 4000); })));
        await document.fonts.ready;
      })()`);
      await sleep(800);
      const height = Math.min(await run("document.documentElement.scrollHeight"), MAX_HEIGHT);
      const { data } = await send("Page.captureScreenshot", {
        format: "png", captureBeyondViewport: true,
        clip: { x: 0, y: 0, width: WIDTH, height, scale: 1 },
      });
      writeFileSync(join(OUT, `${shot.file}.png`), Buffer.from(data, "base64"));
      console.log(`${shot.file}: ${WIDTH}×${height}  ${shot.url}`);
    }
    ws.close();
  } finally {
    browser.kill();
    await sleep(500);
    rmSync(profile, { recursive: true, force: true });
  }
}

main().catch((e) => { console.error(e.message); process.exit(1); });
