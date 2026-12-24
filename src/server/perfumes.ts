import "server-only";
import { z } from "zod";
import { MAX_NOTES, noteOf, type Recipe } from "@/lib/perfume";
import { CommentError, isBanned, suspicion, oneLine } from "./comments";
import { db } from "./db";
import { getSettings } from "./settings";

export const NewPerfume = z.object({
  name: oneLine(50, 2),
  notes: z.record(z.string(), z.number().int().min(1).max(3)).refine((r) => {
    const k = Object.keys(r);
    return k.length >= 2 && k.length <= MAX_NOTES && k.every((id) => noteOf(id));
  }),
});
type Row = { id: number; name: string; notes: string; status: "visible" | "hidden"; pinned: number; created_at: number };
export type Perfume = { id: number; name: string; notes: Recipe; at: number; hidden: boolean; pinned: boolean };
const read = (r: Row): Perfume => ({ id: r.id, name: r.name, notes: JSON.parse(r.notes) as Recipe, at: r.created_at, hidden: r.status === "hidden", pinned: r.pinned === 1 });

export function addPerfume(input: z.infer<typeof NewPerfume>, visitor: string): { perfume: Perfume; held: boolean } {
  const s = getSettings();
  if (!s.perfumesOpen) throw new CommentError("L’orgue ne garde plus de parfums pour le moment.");
  if (isBanned(visitor)) throw new CommentError("Ce parfum n’a pas pu être gardé.");
  // Its scent exists only once: neither the name nor the exact recipe can be taken twice
  const notes = JSON.stringify(Object.fromEntries(Object.entries(input.notes).sort()));
  if (db().get("SELECT 1 FROM perfumes WHERE lower(name) = lower(?)", input.name)) throw new CommentError("Ce nom est déjà pris. Une odeur n’existe qu’une fois.");
  if (db().get("SELECT 1 FROM perfumes WHERE notes = ?", notes)) throw new CommentError("Quelqu’un a déjà composé exactement ce parfum. Ajoutez ou retirez une goutte.");
  const held = suspicion(input.name, s.blockedWords) !== "" || /https?:|www\./i.test(input.name);
  const row = db().get<Row>("INSERT INTO perfumes (name, notes, status, visitor, created_at) VALUES (?, ?, ?, ?, ?) RETURNING *", input.name, notes, held ? "hidden" : "visible", visitor, Date.now())!;
  return { perfume: read(row), held };
}
export const latestPerfumes = (limit = 24) => db().all<Row>("SELECT * FROM perfumes WHERE status = 'visible' ORDER BY pinned DESC, id DESC LIMIT ?", limit).map(read);
export const allPerfumes = (limit = 300) => db().all<Row>("SELECT * FROM perfumes ORDER BY pinned DESC, id DESC LIMIT ?", limit).map(read);
export const setPerfumeHidden = (id: number, hidden: boolean) => db().run("UPDATE perfumes SET status = ? WHERE id = ?", hidden ? "hidden" : "visible", id);
export const pinPerfume = (id: number, pinned: boolean) => db().run("UPDATE perfumes SET pinned = ? WHERE id = ?", pinned ? 1 : 0, id);
export const deletePerfume = (id: number) => db().run("DELETE FROM perfumes WHERE id = ?", id);
