import "server-only";
import { randomBytes } from "node:crypto";
import { carryIds, countWords, parseStory, type Story } from "@/lib/story";
import { db } from "./db";

export type VersionInfo = { id: number; words: number; note: string; author: string; created_at: number };
const newId = () => randomBytes(5).toString("hex");

export function currentStory(): { version: number; words: number; story: Story; updatedAt: number } {
  const row = db().get<{ id: number; words: number; body: string; created_at: number }>("SELECT id, words, body, created_at FROM story_versions ORDER BY id DESC LIMIT 1");
  return row ? { version: row.id, words: row.words, story: JSON.parse(row.body) as Story, updatedAt: row.created_at } : { version: 0, words: 0, story: [], updatedAt: 0 };
}
export const listVersions = () => db().all<VersionInfo>("SELECT id, words, note, author, created_at FROM story_versions ORDER BY id DESC");
export function getVersion(id: number): (VersionInfo & { story: Story }) | null {
  const row = db().get<VersionInfo & { body: string }>("SELECT * FROM story_versions WHERE id = ?", id);
  return row ? { ...row, story: JSON.parse(row.body) as Story } : null;
}

export class StaleVersionError extends Error {}

/** Saves a new version. `basedOn` is the version the editor had open: two people cannot overwrite each other. */
export function saveStory(source: string, author: string, note = "", basedOn?: number): number {
  return db().tx(() => {
    const now = currentStory();
    if (basedOn !== undefined && basedOn !== now.version) throw new StaleVersionError();
    const story = carryIds(now.story, parseStory(source, newId));
    const body = JSON.stringify(story);
    if (now.version && body === JSON.stringify(now.story)) return now.version;
    db().run("INSERT INTO story_versions (body, words, note, author, created_at) VALUES (?, ?, ?, ?, ?)", body, countWords(story), note, author, Date.now());
    return currentStory().version;
  });
}
