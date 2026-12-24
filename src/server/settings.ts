import "server-only";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { db } from "./db";

export const Settings = z.object({
  instagram: z.string().regex(/^[\w.]{0,30}$/).default(""),
  creditName: z.string().max(60).default("Ugravis"),
  creditUrl: z.union([z.literal(""), z.url({ protocol: /^https$/ })]).default("https://github.com/Ugravis"),
  commentsOpen: z.boolean().default(true),
  perfumesOpen: z.boolean().default(true),
  blockedWords: z.string().max(5000).default(""),
  reportsToHide: z.number().int().min(1).max(50).default(3),
  host: z.string().max(400).default(""),
  contact: z.string().max(200).default(""),
});
export type Settings = z.infer<typeof Settings>;

export function getSettings(): Settings {
  const row = db().get<{ value: string }>("SELECT value FROM settings WHERE key = 'site'");
  return Settings.parse(row ? JSON.parse(row.value) : {});
}
export function saveSettings(patch: Partial<Settings>): Settings {
  const next = Settings.parse({ ...getSettings(), ...patch });
  db().run("INSERT INTO settings VALUES ('site', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", JSON.stringify(next));
  return next;
}

/** Random key made on first use and kept in the database: it turns addresses into anonymous marks. */
export function secret(): string {
  db().run("INSERT INTO settings VALUES ('secret', ?) ON CONFLICT(key) DO NOTHING", randomBytes(32).toString("hex"));
  return db().get<{ value: string }>("SELECT value FROM settings WHERE key = 'secret'")!.value;
}
