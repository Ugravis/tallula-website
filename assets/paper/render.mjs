// Draws the pictures of the site: node assets/paper/render.mjs [name ...]   (Chromium from Playwright)
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import sharp from "sharp";
import { SCENES } from "./scenes.mjs";

const OUT = process.env.OUT ?? new URL("../../public/media/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
// The title of the sharing picture uses the font of the site, found in the last build
const media = new URL("../../.next/static/media/", import.meta.url), css = new URL("../../.next/static/chunks/", import.meta.url);
const sheet = readdirSync(css).filter((f) => f.endsWith(".css")).map((f) => readFileSync(new URL(f, css), "utf8")).join("");
const found = [...sheet.matchAll(/@font-face\{font-family:Bellefair;[^}]*?media\/([^)"']+\.woff2)[^}]*unicode-range:U\+\?\?[^}]*\}/gi)][0]?.[1];
const FONT = found ? `@font-face{font-family:Titre;src:url(data:font/woff2;base64,${readFileSync(new URL(found, media)).toString("base64")})}` : "";
if (!FONT) console.warn("Title font not found: run a build first");
const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(SCENES);
const jobs = names.flatMap((name) => (SCENES[name].moods ?? ["nuit", "aube"]).map((mood) => ({ name, mood })));
const browser = await chromium.launch({ executablePath: process.env.E2E_CHROMIUM });
const work = async () => {
  for (let job; (job = jobs.shift()); ) {
    const { w, h, widths, draw, quality = 56, file: where, type = "image/avif" } = SCENES[job.name];
    const big = Math.max(...widths);
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: big / w });
    await page.setContent(`<style>${FONT}body{margin:0;background:transparent}</style>${draw(job.mood)}`);
    await page.evaluate(() => document.fonts.ready);
    const png = (await page.screenshot({ omitBackground: true })).toString("base64");
    for (const width of widths) {
      const image = sharp(Buffer.from(png, "base64")).resize({ width, kernel: "lanczos3" });
      // AVIF without colour subsampling: thin coloured edges on black stay sharp, which WebP cannot do
      const bytes = await (type === "image/jpeg" ? image.flatten().jpeg({ quality: 86 }) : type === "image/png" ? image.png() : image.avif({ quality, chromaSubsampling: "4:4:4", effort: 4 })).toBuffer();
      const file = where?.replace("{w}", width) ?? `${job.name}-${job.mood}-${width}.avif`;
      writeFileSync(`${OUT}/${file}`, bytes);
      console.log(file, `${Math.round(bytes.length / 1024)} kB`);
    }
    await page.close();
  }
};
await Promise.all(Array.from({ length: 4 }, work));
// Where the light behind the glass may go: only the outline of the sky, so a tiny file
if (names.includes("ciel")) {
  const { data, info } = await sharp(`${OUT}/ciel-nuit-800.avif`).ensureAlpha().extractChannel("alpha").raw().toBuffer({ resolveWithObject: true });
  const mask = Buffer.alloc(data.length * 4, 255);
  data.forEach((a, i) => (mask[i * 4 + 3] = a));
  await sharp(mask, { raw: { width: info.width, height: info.height, channels: 4 } }).avif({ quality: 30, effort: 6 }).toFile(`${OUT}/ciel-masque.avif`);
}
await browser.close();
