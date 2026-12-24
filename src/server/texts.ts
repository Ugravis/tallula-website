import "server-only";
import { cache } from "react";
import { TEXTS, type PageKey, type TextsOf } from "@/content/texts";
import { db } from "./db";

const entries = (page: PageKey) => Object.entries(TEXTS[page].entries) as [string, readonly [string, string]][];

/** Texts of a page: what the admin wrote, or the default. */
export const getTexts = cache(<P extends PageKey>(page: P): TextsOf<P> => {
  const own = new Map(db().all<{ key: string; value: string }>("SELECT key, value FROM texts WHERE key LIKE ? || '/%'", page).map((r) => [r.key, r.value]));
  return Object.fromEntries(entries(page).map(([k, [, value]]) => [k, own.get(`${page}/${k}`) ?? value])) as TextsOf<P>;
});

export type TextField = { key: string; label: string; value: string; initial: string; past: number };
export function textFields(page: PageKey): TextField[] {
  const now = getTexts(page) as Record<string, string>;
  const past = new Map(db().all<{ key: string; n: number }>("SELECT key, count(*) AS n FROM text_history GROUP BY key").map((r) => [r.key, r.n]));
  return entries(page).map(([key, [label, initial]]) => ({ key, label, initial, value: now[key]!, past: past.get(`${page}/${key}`) ?? 0 }));
}

export const isPage = (p: string): p is PageKey => Object.hasOwn(TEXTS, p);

/** Writes the fields that changed and keeps each previous wording. Returns how many changed. */
export function saveTexts(page: PageKey, values: Record<string, string>, author: string): number {
  return db().tx(() => {
    let n = 0;
    for (const { key, value: before, initial } of textFields(page)) {
      const value = values[key]?.replace(/\r\n?/g, "\n").trim();
      if (value === undefined || value === before) continue;
      const id = `${page}/${key}`;
      db().run("INSERT INTO text_history (key, value, author, created_at) VALUES (?, ?, ?, ?)", id, before, author, Date.now());
      if (value === initial) db().run("DELETE FROM texts WHERE key = ?", id);
      else db().run("INSERT INTO texts VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at", id, value, Date.now());
      n++;
    }
    return n;
  });
}
export const textPast = (page: PageKey, key: string) =>
  db().all<{ id: number; value: string; author: string; created_at: number }>("SELECT id, value, author, created_at FROM text_history WHERE key = ? ORDER BY id DESC LIMIT 20", `${page}/${key}`);
