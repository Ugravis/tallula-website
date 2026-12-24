import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const PAGES = ["/", "/recit", "/personnages", "/cabinet", "/orgue-a-parfums", "/quartier", "/echos", "/livre-d-or", "/les-toits", "/autrice", "/accessibilite", "/mentions-legales", "/confidentialite", "/nulle-part"];
const prefer = (page: Page, prefs: object) => page.addInitScript((p) => localStorage.setItem("tallula-confort", p), JSON.stringify({ calm: true, ...prefs }));
/** Forms sent within two seconds are taken for robots. */
const human = (page: Page) => page.waitForTimeout(2100);

for (const theme of ["nuit", "aube"])
  for (const path of PAGES)
    test(`${path} (${theme}) is accessible, fits and stays quiet in the console`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => m.type() === "error" && !(path === "/nulle-part" && m.text().includes("404")) && errors.push(m.text()));
      await prefer(page, { theme });
      const response = await page.goto(path);
      expect(response!.status()).toBe(path === "/nulle-part" ? 404 : 200);
      await expect(page.locator("h1")).toHaveCount(1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
      const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"]).analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => `${n.target} ${n.any[0]?.message ?? ""}`).join(" | ")}`)).toEqual([]);
      expect(errors).toEqual([]);
    });

test("search engines get titles, structured data and a sitemap without the secret page", async ({ page, request }) => {
  await page.goto("/recit");
  await expect(page).toHaveTitle(/Tallula/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/recit$/);
  const data = await page.locator('script[type="application/ld+json"]').allTextContents();
  expect(data.map((d) => JSON.parse(d)).length).toBeGreaterThan(0);
  const map = await (await request.get("/sitemap.xml")).text();
  expect(map).toContain("/recit");
  expect(map).not.toContain("les-toits");
  for (const f of ["/og.jpg", "/icon.svg", "/manifest.webmanifest"]) expect((await request.get(f)).status()).toBe(200);
});

test("the ending stays hidden until the story is read", async ({ page }) => {
  await page.goto("/les-toits");
  await expect(page.getByRole("link", { name: "Aller au récit" })).toBeVisible();
  await page.evaluate(() => localStorage.setItem("tallula-lecture", JSON.stringify({ block: "", pct: 100, done: true })));
  await page.reload();
  await expect(page.getByRole("link", { name: "Aller au récit" })).toHaveCount(0);
});

test("a reader leaves a word, gets an answer slot and it shows at once", async ({ page }, info) => {
  const body = `Un mot de test ${info.project.name} ${Date.now()}`;
  await page.goto("/livre-d-or");
  await page.getByLabel("Pseudo").fill("Lectrice");
  await page.getByLabel("Votre mot").fill(body);
  await human(page);
  await page.getByRole("button", { name: "Signer" }).click();
  await expect(page.getByText("Votre message est publié.")).toBeVisible();
  await page.reload();
  await expect(page.getByText(body)).toHaveCount(1);
});

test("a passage can be commented without a mouse", async ({ page }, info) => {
  const body = `Passage ${info.project.name} ${Date.now()}`;
  await page.goto("/recit");
  await page.getByRole("button", { name: /Traces/ }).click();
  await page.getByRole("button", { name: /Commenter ce paragraphe/ }).first().click();
  await page.getByRole("dialog").getByLabel("Pseudo").fill("Lecteur");
  await page.getByRole("dialog").locator("textarea").fill(body);
  await human(page);
  await page.getByRole("dialog").locator("form button").last().click();
  await expect(page.getByRole("dialog").locator("article", { hasText: body })).toBeVisible();
});

test("a perfume is composed, kept, and its name cannot be taken twice", async ({ page }, info) => {
  const name = `Essai ${info.project.name}`;
  await page.goto("/orgue-a-parfums");
  const notes = info.project.name === "mobile" ? ["Pluie", "Santal"] : ["Glycine", "Cacao"];
  const pour = async () => { for (const n of notes) await page.getByRole("button", { name: `Verser une goutte : ${n}` }).click(); };
  await pour();
  await page.getByLabel("Son nom").fill(name);
  await page.getByRole("button", { name: "Garder ce parfum" }).click();
  await expect(page.getByRole("button", { name: `Écouter ${name}` })).toBeVisible();
  await pour();
  await page.getByLabel("Son nom").fill(name);
  await page.getByRole("button", { name: "Garder ce parfum" }).click();
  await expect(page.getByText(/déjà pris/)).toBeVisible();
});

test("comfort settings survive a reload", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Passer au thème clair" }).click();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "aube");
});

test("foreign origins, oversized and malformed writes are refused", async ({ request }) => {
  const ok = { name: "X", body: "Bonjour bonjour" };
  expect((await request.post("/api/comments", { data: ok, headers: { origin: "https://ailleurs.example" } })).status()).toBe(403);
  const origin = "http://localhost:3211";
  expect((await request.post("/api/comments", { data: { ...ok, body: "a".repeat(20000) }, headers: { origin } })).status()).toBeGreaterThanOrEqual(400);
  expect((await request.post("/api/comments", { data: { name: "" }, headers: { origin } })).status()).toBe(400);
});

test("the sound starts at the first gesture, changes near the band, and stays off once turned off", async ({ page }) => {
  const asked: string[] = [];
  page.on("request", (r) => void (r.url().includes("/audio/") && asked.push(r.url().split("/").pop()!)));
  await page.goto("/les-toits");
  await page.waitForTimeout(400);
  expect(asked).toEqual([]);
  await page.getByRole("link", { name: "Entrer par la lucarne rouge" }).click();
  await expect.poll(() => asked).toContain("concert.m4a");
  await page.getByRole("button", { name: "Couper le son" }).click();
  await expect(page.getByRole("button", { name: "Remettre le son" })).toBeVisible();
  asked.length = 0;
  await page.goto("/personnages");
  await page.getByRole("heading", { level: 1 }).click();
  await page.waitForTimeout(500);
  expect(asked).toEqual([]);
  await page.getByRole("button", { name: "Son et volume" }).click();
  await page.getByRole("slider", { name: "Volume" }).fill("40");
  await expect.poll(() => asked.length).toBeGreaterThan(0);
});

test("the guest book closes the story, and a perfume tunes the music", async ({ page }) => {
  await page.goto("/recit");
  await expect(page.getByRole("heading", { name: "Le livre d’or", exact: true })).toHaveCount(1);
  await expect(page.getByLabel("Votre mot")).toHaveCount(1);
  await page.goto("/orgue-a-parfums");
  for (const n of ["Encens", "Santal"]) await page.getByRole("button", { name: `Verser une goutte : ${n}` }).click();
  await expect(page.getByText("Avis de la femme aux biscuits")).toBeVisible();
  await page.getByRole("button", { name: "Accorder la musique du site" }).click();
  await page.reload();
  await page.getByRole("button", { name: "Son et volume" }).click();
  await expect(page.getByText("La musique suit votre parfum")).toBeVisible();
  await page.getByRole("button", { name: "Retirer ce parfum" }).click();
  await expect(page.getByText("La musique suit votre parfum")).toHaveCount(0);
});
