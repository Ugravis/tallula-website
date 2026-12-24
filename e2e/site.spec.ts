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
      // A phone widens its window to fit what sticks out: compare with the screen itself
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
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

test("the roofs are in the menu and the footer from the first visit", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("contentinfo").getByRole("link", { name: "Les toits", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Plus de pages" }).click();
  await page.getByRole("dialog").getByRole("link", { name: /^Les toits/ }).click();
  await expect(page).toHaveURL(/\/les-toits$/);
  // The red scene is not announced anywhere on the way
  await expect(page.locator("header, footer").getByText(/grenier|lucarne/i)).toHaveCount(0);
});

test("the ending stays hidden until the story is read", async ({ page }) => {
  await page.goto("/les-toits");
  await expect(page.getByRole("link", { name: "Aller au récit" })).toBeVisible();
  await page.evaluate(() => localStorage.setItem("tallula-lecture", JSON.stringify({ block: "", pct: 100, done: true })));
  await page.reload();
  await expect(page.getByRole("link", { name: "Aller au récit" })).toHaveCount(0);
});

test("a reader leaves a word, gets an answer slot, it shows at once and becomes a star", async ({ page }, info) => {
  const body = `Un mot de test ${info.project.name} ${Date.now()}`;
  await page.goto("/livre-d-or");
  await page.getByLabel("Pseudo").fill("Lectrice");
  await page.getByLabel("Votre mot").fill(body);
  await human(page);
  await page.getByRole("button", { name: "Signer" }).click();
  await expect(page.getByText("Votre message est publié.")).toBeVisible();
  await page.reload();
  await expect(page.getByText(body)).toHaveCount(1);
  // It has also lit a star above the roofs, which leads back to it
  await page.goto("/les-toits");
  const star = page.getByRole("list", { name: "Constellation des lecteurs" }).getByRole("listitem").filter({ hasText: body });
  await star.getByRole("button").first().focus();
  await page.keyboard.press("Enter");
  await expect(star.getByText(body)).toBeVisible();
  // Nothing of the scene covers the word, and its heart is counted, kept and taken back
  const heart = star.getByRole("button", { name: "Cœur pour le mot de Lectrice" });
  await heart.click();
  await expect(heart).toHaveAttribute("aria-pressed", "true");
  await expect(heart).toHaveText(/1$/);
  await star.getByRole("link", { name: "Lire dans le livre d’or" }).click();
  await expect(page).toHaveURL(/livre-d-or#mot-\d+/);
  const same = page.getByRole("listitem").filter({ hasText: body }).getByRole("button", { name: "Cœur pour le mot de Lectrice" });
  await expect(same).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await expect(same).toHaveAttribute("aria-pressed", "true");
  await expect(same).toHaveText(/1$/);
  await same.click();
  await expect(same).toHaveAttribute("aria-pressed", "false");
  await expect(same).toHaveText(/0$/);
  await expect(page).toHaveURL(/livre-d-or#mot-\d+/);
  await expect(page.getByText(body)).toBeVisible();
});

test("words typed before the page has finished loading are kept", async ({ page }) => {
  await page.route("**/_next/static/chunks/*.js", async (r) => {
    await new Promise((done) => setTimeout(done, 900));
    await r.continue();
  });
  await page.goto("/livre-d-or", { waitUntil: "commit" });
  await page.getByLabel("Pseudo").fill("Pressée");
  await page.getByLabel("Votre mot").fill("a");
  await page.waitForLoadState("networkidle");
  await page.getByLabel("Votre mot").press("End");
  await page.getByLabel("Votre mot").pressSequentially("bc");
  await expect(page.getByLabel("Votre mot")).toHaveValue("abc");
  await expect(page.getByLabel("Pseudo")).toHaveValue("Pressée");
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
  const trace = page.getByRole("dialog").locator("article", { hasText: body });
  await expect(trace).toBeVisible();
  // Reporting it opens a second window, and closing that one leaves the traces open
  await trace.getByRole("button", { name: "Signaler" }).click();
  const why = page.getByRole("dialog", { name: "Signaler ce message" });
  await why.getByLabel("Informations personnelles").check();
  await why.getByRole("button", { name: "Envoyer le signalement" }).click();
  await expect(why).toHaveCount(0);
  await expect(trace.getByRole("button", { name: "Signalé, merci" })).toBeVisible();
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
  page.on("request", (r) => void (r.url().includes("/audio/") && asked.push(r.url().split("/").pop()!.split("?")[0]!)));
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

test("nine hidden cats, one per page, bring a choir to the roofs", async ({ page }) => {
  await prefer(page, {});
  const pages = ["/", "/recit", "/personnages", "/cabinet", "/orgue-a-parfums", "/quartier", "/echos", "/livre-d-or", "/autrice"];
  for (const [i, path] of pages.entries()) {
    await page.goto(path);
    await page.getByRole("button", { name: "Un chat caché" }).click();
    await expect(page.getByRole("status").filter({ hasText: i === 0 ? "Un chat !" : i === 8 ? "Le neuvième chat" : `${i + 1} chats sur 9` })).toBeVisible();
    if (i === 1) {
      await page.getByRole("status").getByRole("button", { name: "Fermer" }).click();
      await expect(page.getByRole("status").filter({ hasText: "2 chats sur 9" })).toHaveCount(0);
    }
  }
  await page.getByRole("link", { name: "Ils vous attendent sur les toits" }).click();
  const choir = page.getByRole("list", { name: "Les neuf chats" }).getByRole("button");
  await expect(choir).toHaveCount(9);
  await choir.first().click();
  // The top row of a French keyboard, without Shift
  await page.evaluate(() => dispatchEvent(new KeyboardEvent("keydown", { code: "Digit3", key: "\"" })));
  await expect(choir.nth(2).locator("[data-sing]")).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag22aa"]).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
  await page.getByRole("button", { name: "Réinitialiser" }).click();
  await page.getByRole("button", { name: "Oui, cacher à nouveau les chats" }).click();
  await expect(page.getByText("Les neuf chats sont sur les toits")).toHaveCount(0);
  await page.goto("/personnages");
  await expect(page.getByRole("button", { name: "Un chat caché" })).toBeVisible();
});

test("the cat hour follows the reader's clock, and the sky follows the moon", async ({ page }) => {
  await page.clock.install({ time: new Date("2027-01-07T02:30:00") });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "L’heure du chat" })).toBeVisible();
  await page.goto("/personnages");
  await expect(page.getByRole("link", { name: /Nuit sans lune/ })).toBeVisible();
  await page.clock.setFixedTime(new Date("2027-01-22T15:00:00"));
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("heading", { name: "L’heure du chat" })).toHaveCount(0);
  await page.goto("/personnages");
  await expect(page.getByRole("img", { name: /La lune de ce soir : pleine lune/ })).toBeVisible();
});

test("a perfume becomes a picture to keep", async ({ page }) => {
  await prefer(page, {});
  await page.goto("/orgue-a-parfums");
  for (const n of ["Pluie", "Peau tiède"]) await page.getByRole("button", { name: `Verser une goutte : ${n}` }).click();
  await page.getByRole("button", { name: "En faire un vitrail" }).click();
  const dialog = page.getByRole("dialog", { name: "Votre vitrail" });
  await dialog.getByLabel("Votre phrase").fill("Rien que pour moi");
  await expect(dialog.getByRole("img", { name: /Rien que pour moi/ })).toBeVisible();
  const download = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "Enregistrer l’image" }).click();
  expect((await download).suggestedFilename()).toBe("mon-vitrail-tallula.png");
});

test("every page carries what search engines and shared links need", async ({ request }) => {
  const seen = new Set<string>();
  for (const path of ["/", "/recit", "/personnages", "/cabinet", "/orgue-a-parfums", "/quartier", "/echos", "/livre-d-or", "/autrice", "/accessibilite", "/mentions-legales", "/confidentialite"]) {
    const html = await (await request.get(path)).text();
    const read = (r: RegExp) => r.exec(html)?.[1] ?? "";
    const [title, description] = [read(/<title>([^<]+)/), read(/<meta name="description" content="([^"]+)/)];
    expect(title.length, path).toBeGreaterThan(10);
    expect(title.length, path).toBeLessThanOrEqual(60);
    expect(description.length, path).toBeGreaterThan(60);
    expect(description.length, path).toBeLessThanOrEqual(170);
    expect(seen.has(title) || seen.has(description), path).toBe(false);
    seen.add(title).add(description);
    expect(new URL(read(/<link rel="canonical" href="([^"]+)/)).pathname).toBe(path);
    expect(read(/property="og:image" content="([^"]+)/), path).toMatch(/og\.jpg$/);
    expect(read(/property="og:url" content="([^"]+)/), path).not.toBe("");
    expect(html.match(/<h1/g), path).toHaveLength(1);
    expect(html, path).toContain("application/ld+json");
  }
  expect((await request.get("/og.jpg")).status()).toBe(200);
  expect((await request.get("/favicon.ico")).status()).toBe(200);
  const roofs = await (await request.get("/les-toits")).text();
  expect(roofs).toMatch(/<meta name="robots" content="noindex/);
  expect(await (await request.get("/sitemap.xml")).text()).not.toContain("les-toits");
});

test("the home page opens on the cat, with the title and the button in sight", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole("main").getByRole("link", { name: /Lire|Commencer|Reprendre/ }).first()).toBeInViewport({ ratio: 1 });
  // The pictures are laid behind the words, not stacked above them
  for (const img of ["buste", "rue"]) {
    const stage = page.locator(`img[src*="/${img}-nuit"]`).locator("xpath=ancestor::div[2]");
    await expect(stage).toHaveCSS("position", "absolute");
  }
});

test("the roofs open at the top, never by way of the hidden scene", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("tallula-lecture", JSON.stringify({ block: "", pct: 100, done: true })));
  for (const from of ["/", "/recit", "/livre-d-or"]) {
    await page.goto(from);
    const link = page.getByRole("contentinfo").getByRole("link", { name: "Les toits" });
    await link.scrollIntoViewIfNeeded();
    await page.evaluate(() => {
      const seen: number[] = ((window as unknown as { seen: number[] }).seen = []);
      const look = () => {
        if (document.querySelector("#grenier")) seen.push(scrollY);
        requestAnimationFrame(look);
      };
      look();
    });
    await link.click();
    await expect(page.getByRole("heading", { level: 1, name: "Les toits" })).toBeVisible();
    await page.waitForTimeout(700);
    expect(await page.evaluate(() => Math.max(...(window as unknown as { seen: number[] }).seen))).toBe(0);
  }
  // Coming back to them does not move either; asking for the scene still leads to it
  await page.getByRole("banner").getByRole("link", { name: "Tallula, accueil" }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.goBack();
  await expect(page.getByRole("heading", { level: 1, name: "Les toits" })).toBeInViewport();
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await page.getByRole("link", { name: "Entrer par la lucarne rouge" }).click();
  await expect(page.locator("#grenier")).toBeInViewport({ ratio: 0.3 });
});
