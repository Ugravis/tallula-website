import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe.configure({ mode: "serial" });
const PASSWORD = "une-phrase-de-test";

test("admin pages are closed to visitors", async ({ page }) => {
  for (const p of ["/admin", "/admin/recit", "/admin/recit/versions", "/admin/textes/accueil", "/admin/moderation", "/admin/reglages"]) {
    await page.goto(p);
    await expect(page).toHaveURL(/\/admin\/connexion$/);
  }
});

test("an editor signs in, edits, moderates and restores", async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto("/admin/connexion");
  await page.getByRole("button", { name: "Entrer" }).click();
  await expect(page.getByText("Ce champ est à remplir.").first()).toBeVisible();
  await page.getByLabel("Nom").fill("Testeuse");
  await page.getByLabel("Mot de passe").fill(PASSWORD);
  await page.getByRole("button", { name: "Entrer" }).click();
  await expect(page.getByRole("heading", { name: "Fréquentation" })).toBeVisible();

  const problems: string[] = [];
  for (const theme of ["nuit", "aube"])
    for (const p of ["/admin", "/admin/recit", "/admin/recit/versions", "/admin/recit/versions/1", "/admin/textes/presences", "/admin/moderation?voir=all", "/admin/reglages"]) {
      await page.evaluate((t) => localStorage.setItem("tallula-confort", JSON.stringify({ theme: t, calm: true })), theme);
      await page.goto(p);
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/admin-${theme}-${p.replace(/\W+/g, "-")}.png` });
      const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
      problems.push(...violations.map((v) => `${p} ${theme} ${v.id}: ${v.nodes.slice(0, 2).map((n) => n.target).join(" | ")}`));
    }
  expect(problems).toEqual([]);

  // Story: edit, publish, compare, restore
  await page.goto("/admin/recit");
  const first = page.getByLabel("Texte de la scène 1");
  await first.fill(`${await first.inputValue()}\n\nUne phrase ajoutée par le test.`);
  await page.getByRole("button", { name: "Enregistrer et publier" }).click();
  await expect(page.getByText("Enregistré et publié.")).toBeVisible();
  await page.goto("/recit");
  await expect(page.getByText("Une phrase ajoutée par le test.")).toHaveCount(1);
  await page.goto("/admin/recit/versions/1");
  await expect(page.locator("ins", { hasText: "Une phrase ajoutée par le test." })).toBeVisible();
  await page.getByRole("button", { name: "Rétablir" }).click();
  await page.getByRole("button", { name: "Oui" }).click();
  await expect(page.getByText("Les deux textes sont identiques.")).toBeVisible();

  // Site texts
  await page.goto("/admin/textes/autrice");
  await page.getByLabel(/titre/i).first().fill("Titre du test");
  await page.getByRole("button", { name: "Enregistrer et publier" }).click();
  await expect(page.getByText("Un texte enregistré et publié.")).toBeVisible();
  await page.goto("/autrice");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Titre du test");

  // Signature, then answer and hide a reader's message
  await page.goto("/admin/reglages");
  await page.getByLabel(/Le nom affiché/).fill("La plume");
  await page.getByRole("button", { name: "Enregistrer" }).last().click();
  await expect(page.getByText(/Signature enregistrée/)).toBeVisible();
  const reader = await (await page.context().browser()!.newContext({ extraHTTPHeaders: { "x-forwarded-for": "203.0.113.9" } })).newPage();
  await reader.goto("/livre-d-or");
  await reader.getByLabel("Pseudo").fill("La plume");
  await reader.getByLabel("Votre mot").fill("Je me fais passer pour quelqu’un.");
  await reader.waitForTimeout(2100); // Faster than that is taken for a robot
  await reader.getByRole("button", { name: "Signer" }).click();
  await expect(reader.getByText(/pseudo est réservé/)).toBeVisible();
  await reader.getByLabel("Pseudo").fill("Curieux");
  await reader.getByLabel("Votre mot").fill("Message à modérer");
  await reader.getByRole("button", { name: "Signer" }).click();
  await expect(reader.getByText("Votre message est publié.")).toBeVisible();
  await page.goto("/admin/moderation?voir=all&q=mod%C3%A9rer");
  await page.getByText("Répondre", { exact: true }).click();
  await page.getByLabel(/Votre réponse/).fill("Merci de votre lecture.");
  await page.getByRole("button", { name: /Répondre en tant que La plume/ }).click();
  await expect(page.getByText("Réponse publiée.")).toBeVisible();
  await reader.reload();
  await expect(reader.getByText("Merci de votre lecture.")).toHaveCount(1);
  // A report asks why, and the moderators read the answer
  await reader.getByRole("listitem").filter({ hasText: "Message à modérer" }).getByRole("button", { name: "Signaler" }).click();
  const why = reader.getByRole("dialog", { name: "Signaler ce message" });
  await expect(why.getByRole("button", { name: "Envoyer le signalement" })).toBeDisabled();
  await why.getByLabel("Autre raison").check();
  await why.getByLabel("Votre raison").fill("Il se moque de moi");
  const { violations } = await new AxeBuilder({ page: reader }).withTags(["wcag2a", "wcag2aa", "wcag22aa"]).analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
  await why.getByRole("button", { name: "Envoyer le signalement" }).click();
  await expect(reader.getByText("Signalé, merci")).toBeVisible();
  await expect(why).toHaveCount(0);
  await page.goto("/admin/moderation?voir=all&q=mod%C3%A9rer");
  await expect(page.getByRole("list", { name: "Raisons des signalements" })).toHaveText("Il se moque de moi");
  await page.getByRole("button", { name: "Masquer" }).first().click();
  await expect(page.getByText("masqué à la main").first()).toBeVisible();
  await reader.reload();
  await expect(reader.getByText("Message à modérer")).toHaveCount(0);
  await reader.close();

  await page.getByRole("button", { name: "Se déconnecter" }).click();
  await expect(page).toHaveURL(/connexion$/);
  await page.getByLabel("Nom").fill("Testeuse");
  await page.getByLabel("Mot de passe").fill("mauvais");
  await page.getByRole("button", { name: "Entrer" }).click();
  await expect(page.getByText("Nom ou mot de passe incorrect.")).toBeVisible();
});
