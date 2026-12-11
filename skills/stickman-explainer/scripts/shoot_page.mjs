#!/usr/bin/env node
/**
 * Screenshot a real source page (article, report, central-bank page) AND get the exact pixel boxes of
 * the phrases you want to highlight, so DocShot marks land on the words with no guessing.
 *
 *   node shoot_page.mjs <url> <out.png> [--find "phrase one"] [--find "phrase two"] [--width 1400] [--height 1600]
 *                       [--full] [--scroll-to "phrase"] [--dpr 2] [--keep-fixed] [--wait 1500]
 *
 * Writes <out.png> and <out>.boxes.json:
 *   { "w": 2800, "h": 3200, "boxes": { "phrase one": [[x,y,w,h], ...one rect per text line] }, "missing": [] }
 * (pixel units of the PNG, i.e. already multiplied by --dpr). Use each line rect as one { kind: "hl" } mark.
 *
 * Run it from your Remotion project folder (install.sh adds playwright-core there; no browser download needed).
 * Browser: $CHROME_PATH, else Remotion's chrome-headless-shell in node_modules/.remotion, else Google Chrome.
 * PDFs: open the PDF in Chrome yourself and screenshot the page, then measure the rects on the PNG.
 */
import fs from "node:fs";
import path from "node:path";
import os from "node:os";

const args = process.argv.slice(2);
if (args.length < 2) { console.error("usage: node shoot_page.mjs <url> <out.png> [--find \"phrase\"] ..."); process.exit(1); }
const [url, out] = args;
const finds = []; let width = 1400, height = 1600, full = false, dpr = 2, keepFixed = false, wait = 1500, scrollTo = null;
for (let i = 2; i < args.length; i++) {
  const a = args[i];
  if (a === "--find") finds.push(args[++i]);
  else if (a === "--width") width = +args[++i];
  else if (a === "--height") height = +args[++i];
  else if (a === "--full") full = true;
  else if (a === "--dpr") dpr = +args[++i];
  else if (a === "--keep-fixed") keepFixed = true;
  else if (a === "--wait") wait = +args[++i];
  else if (a === "--scroll-to") scrollTo = args[++i];
}

function findChrome() {
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) return process.env.CHROME_PATH;
  let dir = process.cwd();
  for (let k = 0; k < 6; k++) {
    const base = path.join(dir, "node_modules/.remotion/chrome-headless-shell");
    if (fs.existsSync(base)) {
      const stack = [base];
      while (stack.length) {
        const d = stack.pop();
        for (const e of fs.readdirSync(d, { withFileTypes: true })) {
          const p = path.join(d, e.name);
          if (e.isDirectory()) stack.push(p);
          else if (/^chrome-headless-shell(\.exe)?$/.test(e.name)) return p;
        }
      }
    }
    dir = path.dirname(dir);
  }
  const sys = {
    darwin: ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"],
    win32: ["C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe"],
    linux: ["/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"],
  }[os.platform()] ?? [];
  return sys.find((p) => fs.existsSync(p));
}

let chromium;
try {
  // resolve playwright-core from the folder you run this in (your Remotion project), not from the plugin folder
  const { createRequire } = await import("node:module");
  const { pathToFileURL } = await import("node:url");
  const req = createRequire(path.join(process.cwd(), "noop.js"));
  const mod = await import(pathToFileURL(req.resolve("playwright-core")).href);
  chromium = mod.chromium ?? mod.default?.chromium;
  if (!chromium) throw new Error("no chromium export");
} catch { console.error("MISSING playwright-core. Run this from your Remotion project folder, or: npm i -D playwright-core"); process.exit(2); }
const exe = findChrome();
if (!exe) { console.error("No Chrome found. Set CHROME_PATH to a Chrome/Chromium binary."); process.exit(2); }

const browser = await chromium.launch({ executablePath: exe, headless: true });
const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: dpr });
await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60000 });
await page.waitForTimeout(wait);
if (!keepFixed) {
  // hide cookie banners, sticky headers, chat widgets: anything fixed/sticky that would cover the text
  await page.evaluate(() => {
    for (const el of document.querySelectorAll("body *")) {
      const p = getComputedStyle(el).position;
      if (p === "fixed" || p === "sticky") el.style.setProperty("display", "none", "important");
    }
  });
}
if (scrollTo) {
  await page.evaluate((needle) => {
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let n; while ((n = w.nextNode())) if (n.textContent.toLowerCase().includes(needle.toLowerCase())) { n.parentElement.scrollIntoView({ block: "center" }); return; }
  }, scrollTo);
  await page.waitForTimeout(400);
}

const res = await page.evaluate(({ finds, full }) => {
  const norm = (s) => s.replace(/\s+/g, " ").toLowerCase();
  const nodes = []; let text = "";
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = w.nextNode())) {
    const t = n.textContent.replace(/\s+/g, " ");
    if (!t.trim()) continue;
    nodes.push({ n, start: text.length, raw: n.textContent });
    text += t;
  }
  const low = text.toLowerCase();
  const locate = (idx) => {
    for (const x of nodes) {
      const len = x.raw.replace(/\s+/g, " ").length;
      if (idx < x.start + len) {
        // map collapsed-whitespace offset back to raw offset
        let k = 0, c = 0; const r = x.raw;
        while (k < r.length && c < idx - x.start) { if (/\s/.test(r[k])) { while (k + 1 < r.length && /\s/.test(r[k + 1])) k++; } k++; c++; }
        return [x.n, Math.min(k, r.length)];
      }
    }
    return null;
  };
  const ox = full ? 0 : -window.scrollX, oy = full ? window.scrollY : 0;
  const boxes = {}, missing = [];
  for (const f of finds) {
    const i = low.indexOf(norm(f));
    if (i < 0) { missing.push(f); continue; }
    const a = locate(i), b = locate(i + norm(f).length);
    if (!a || !b) { missing.push(f); continue; }
    const r = document.createRange(); r.setStart(a[0], a[1]); r.setEnd(b[0], b[1]);
    const lines = [];
    for (const q of r.getClientRects()) {
      if (q.width < 2) continue;
      const L = lines.find((l) => Math.abs(l.y - q.top) < q.height * 0.5);
      if (L) { const x2 = Math.max(L.x + L.w, q.right); L.x = Math.min(L.x, q.left); L.w = x2 - L.x; L.h = Math.max(L.h, q.height); }
      else lines.push({ x: q.left, y: q.top, w: q.width, h: q.height });
    }
    boxes[f] = lines.map((l) => [l.x + (full ? window.scrollX : 0), l.y + oy, l.w, l.h]);
  }
  return { boxes, missing };
}, { finds, full });

await page.screenshot({ path: out, fullPage: full });
const dims = await page.evaluate((full) => full ? [document.documentElement.scrollWidth, document.documentElement.scrollHeight] : [window.innerWidth, window.innerHeight], full);
const scale = (r) => r.map((v) => Math.round(v * dpr));
const boxes = Object.fromEntries(Object.entries(res.boxes).map(([k, v]) => [k, v.map(scale)]));
const meta = { url, w: Math.round(dims[0] * dpr), h: Math.round(dims[1] * dpr), boxes, missing: res.missing };
fs.writeFileSync(out.replace(/\.png$/i, "") + ".boxes.json", JSON.stringify(meta, null, 1));
await browser.close();
console.log(`saved ${out} (${meta.w}x${meta.h})`);
for (const [k, v] of Object.entries(boxes)) console.log(`  "${k}": ${v.length} line(s) ${JSON.stringify(v)}`);
if (res.missing.length) console.log("  NOT FOUND:", res.missing.join(" | "), "(check spelling, or the text is inside an image/PDF)");
