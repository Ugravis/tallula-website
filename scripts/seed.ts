/**
 * Fills an empty database. Uses private/ when it is there (story, author details), the demo text otherwise.
 * `--force` writes the story again as a new version; nothing is ever erased.
 */
import { existsSync, readFileSync } from "node:fs";
import { isPage, saveTexts } from "@/server/texts";
import { getSettings, saveSettings, type Settings } from "@/server/settings";
import { savePortrait } from "@/server/portrait";
import { currentStory, saveStory } from "@/server/story-repo";

// The author's picture can be added or changed at any time: assets/portrait.py makes it
if (!process.argv.includes("--demo") && existsSync("private/portrait.avif") && savePortrait(readFileSync("private/portrait.avif"))) console.log("Portrait saved.");
const force = process.argv.includes("--force");
const demo = process.argv.includes("--demo") || !existsSync("private/story.txt");
if (currentStory().version && !force) {
  console.log("Already seeded, nothing changed (use --force to write the story again).");
} else {
  saveStory(readFileSync(demo ? "content/demo.txt" : "private/story.txt", "utf8"), "Import", demo ? "Texte de démonstration" : "Première version");
  if (!demo && existsSync("private/site.json")) {
    const site = JSON.parse(readFileSync("private/site.json", "utf8")) as { settings: Partial<Settings>; texts: Record<string, string> };
    saveSettings(site.settings);
    const pages = Map.groupBy(Object.entries(site.texts), ([k]) => k.split("/")[0]!);
    for (const [page, list] of pages) if (isPage(page)) saveTexts(page, Object.fromEntries(list.map(([k, v]) => [k.slice(page.length + 1), v])), "Import");
  }
  const { words, story } = currentStory();
  console.log(`${demo ? "Demo" : "Private"} story: ${story.length} scenes, ${words} words. Instagram ${getSettings().instagram ? "set" : "not set"}.`);
}
