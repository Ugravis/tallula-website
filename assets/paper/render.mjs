// Draws the pictures of the site: node assets/paper/render.mjs [name ...]   (Chromium from Playwright)
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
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
    const { w, h, widths, draw, quality = 0.72, file: where, type = "image/webp" } = SCENES[job.name];
    const big = Math.max(...widths);
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: big / w });
    await page.setContent(`<style>${FONT}body{margin:0;background:transparent}</style>${draw(job.mood)}`);
    await page.evaluate(() => document.fonts.ready);
    const png = (await page.screenshot({ omitBackground: true })).toString("base64");
    for (const width of widths) {
      // Chromium writes the WebP files itself
      const data = await page.evaluate(async ([src, width, ratio, q, type]) => {
        const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${src}`)).blob(), { resizeWidth: width, resizeHeight: Math.round(width * ratio), resizeQuality: "high" });
        const c = Object.assign(document.createElement("canvas"), { width: image.width, height: image.height });
        c.getContext("2d").drawImage(image, 0, 0);
        return c.toDataURL(type, type === "image/jpeg" ? 0.86 : q).split(",")[1];
      }, [png, width, h / w, quality, type]);
      const file = where?.replace("{w}", width) ?? `${job.name}-${job.mood}-${width}.webp`;
      const bytes = Buffer.from(data, "base64");
      writeFileSync(`${OUT}/${file}`, bytes);
      console.log(file, `${Math.round(bytes.length / 1024)} kB`);
    }
    await page.close();
  }
};
await Promise.all(Array.from({ length: 4 }, work));
await browser.close();
