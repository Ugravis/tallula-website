import "server-only";
import { createHash } from "node:crypto";
import { db } from "./db";

/** The author's picture lives in the database, like everything about them: never in the repository. */
const read = () => db().get<{ value: string }>("SELECT value FROM settings WHERE key = 'portrait'")?.value;

export const portrait = (): Uint8Array<ArrayBuffer> | null => {
  const value = read();
  return value ? new Uint8Array(Buffer.from(value, "base64")) : null;
};
export function savePortrait(avif: Buffer): boolean {
  const value = avif.toString("base64");
  if (value === read()) return false;
  db().run("INSERT INTO settings VALUES ('portrait', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", value);
  return true;
}
/** Address of the picture, which changes with it, or null when there is none. */
export function portraitUrl(): string | null {
  const value = read();
  return value ? `/portrait?v=${createHash("sha256").update(value).digest("hex").slice(0, 10)}` : null;
}
