import "server-only";
import { z } from "zod";
import { locate, plainText, type Story } from "@/lib/story";
import { db } from "./db";
import { getSettings } from "./settings";
import { currentStory } from "./story-repo";
import { heartOf } from "./visitor";

/** Invisible characters, text direction tricks and piles of accents serve only to deceive or to break the page. */
export const clean = (s: string) => s.normalize("NFC").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u00AD\u200B\u200E\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/g, "").replace(/(\p{M}{2})\p{M}+/gu, "$1");
export const oneLine = (max: number, min = 1) => z.string().transform((s) => clean(s).replace(/\s+/g, " ").trim()).pipe(z.string().min(min).max(max));
export const NewComment = z.object({
  name: oneLine(40),
  body: z.string().transform((s) => clean(s).replace(/\r\n?/g, "\n").replace(/\n{3,}/g, "\n\n").trim()).pipe(z.string().min(2).max(1500)),
  parentId: z.number().int().positive().optional(),
  passage: z.object({ blockId: z.string().max(40), start: z.number().int().min(0), end: z.number().int().positive() }).optional(),
});
export type NewComment = z.infer<typeof NewComment>;

export type PublicComment = { id: number; parentId: number | null; name: string; body: string; staff: boolean; at: number; hearts: number };
export type PassageThread = { blockId: string; start: number; end: number; quote: string; comments: PublicComment[] };
export type CommentRow = {
  id: number; scope: "book" | "passage"; parent_id: number | null; block_id: string | null; start_at: number | null; end_at: number | null; quote: string | null;
  name: string; body: string; staff: number; status: "visible" | "hidden"; reason: string; visitor: string | null; created_at: number; reviewed_at: number | null; hearts?: number;
};
const toPublic = (r: CommentRow): PublicComment => ({ id: r.id, parentId: r.parent_id, name: r.name, body: r.body, staff: r.staff === 1, at: r.created_at, hearts: r.hearts ?? 0 });
const HEARTS = "(SELECT count(*) FROM hearts h WHERE h.comment_id = c.id) AS hearts";

/** Reader messages published in ten minutes before the next ones are held. */
const WAVE = 60;
export class CommentError extends Error {}

/** Published at once. Only an obvious problem (blocked word, several links) keeps a message aside for a look. */
export function addComment(input: NewComment, visitor: string | null, staff = false): { comment: PublicComment; held: boolean } {
  const settings = getSettings();
  if (!staff && !settings.commentsOpen) throw new CommentError("Les commentaires sont fermés pour le moment.");
  if (visitor && isBanned(visitor)) throw new CommentError("Ce message n’a pas pu être publié.");
  if (!staff && isReservedName(input.name)) throw new CommentError("Ce pseudo est réservé. Choisissez-en un autre.");

  const parent = input.parentId ? db().get<CommentRow>("SELECT * FROM comments WHERE id = ? AND status = 'visible'", input.parentId) : undefined;
  if (input.parentId && !parent) throw new CommentError("Le message auquel vous répondez n’existe plus.");
  const root = parent?.parent_id ?? parent?.id ?? null;

  let place: { block: string; start: number; end: number; quote: string } | null = null;
  if (parent?.scope === "passage") place = { block: parent.block_id!, start: parent.start_at!, end: parent.end_at!, quote: parent.quote! };
  else if (!parent && input.passage) {
    const block = currentStory().story.flatMap((s) => s.blocks).find((b) => b.id === input.passage!.blockId);
    const text = block && plainText(block.text);
    const { start, end } = input.passage;
    if (!text || end > text.length || end <= start || !text.slice(start, end).trim()) throw new CommentError("Ce passage a changé. Rechargez la page.");
    place = { block: block.id, start, end, quote: text.slice(start, end) };
  }
  if (visitor && db().get("SELECT 1 FROM comments WHERE visitor = ? AND body = ? AND created_at > ?", visitor, input.body, Date.now() - 864e5))
    throw new CommentError("Vous avez déjà envoyé ce message.");

  // A wave from many addresses at once waits for a look instead of filling the page
  const wave = !staff && db().get<{ n: number }>("SELECT count(*) AS n FROM comments WHERE staff = 0 AND created_at > ?", Date.now() - 6e5)!.n >= WAVE;
  const reason = staff ? "" : suspicion(`${input.name} ${input.body}`, settings.blockedWords) || (wave ? "afflux de messages" : "");
  const row = db().get<CommentRow>(
    `INSERT INTO comments (scope, parent_id, block_id, start_at, end_at, quote, name, body, staff, status, reason, visitor, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING *`,
    place ? "passage" : "book", root, place?.block ?? null, place?.start ?? null, place?.end ?? null, place?.quote ?? null,
    input.name, input.body, staff ? 1 : 0, reason ? "hidden" : "visible", reason, visitor, Date.now(),
  )!;
  return { comment: toPublic(row), held: reason !== "" };
}

/** Cyrillic and Greek letters that pass for Latin ones. */
const TWINS: Record<string, string> = { а: "a", е: "e", о: "o", р: "p", с: "c", у: "y", х: "x", і: "i", ѕ: "s", к: "k", м: "m", н: "h", т: "t", в: "b", α: "a", ε: "e", ο: "o", ρ: "p", ι: "i", κ: "k", ν: "v", τ: "t", υ: "u" };
const fold = (s: string) => s.normalize("NFKD").toLowerCase().replace(/[а-яіѕα-ω]/g, (c) => TWINS[c] ?? c).replace(/\p{M}/gu, "");
export function suspicion(text: string, blockedWords: string): string {
  const words = ` ${fold(text).replace(/[^\p{L}\p{N}]+/gu, " ")} `;
  const hit = blockedWords.split(/[\n,]+/).map((w) => fold(w).replace(/[^\p{L}\p{N}]+/gu, " ").trim()).find((w) => w && words.includes(` ${w} `));
  if (hit) return `mot bloqué : ${hit}`;
  if ((text.match(/https?:\/\/|www\./gi)?.length ?? 0) > 1) return "plusieurs liens";
  return "";
}
function isReservedName(name: string): boolean {
  const n = fold(name).replace(/[^a-z0-9]/g, "");
  if (["lautrice", "autrice", "admin", "administrateur", "moderation", "moderateur"].includes(n)) return true;
  return db().all<{ signature: string }>("SELECT signature FROM users WHERE signature <> ''").some((u) => fold(u.signature).replace(/[^a-z0-9]/g, "") === n);
}

export function bookComments(limit = 200): PublicComment[] {
  return db().all<CommentRow>(
    `SELECT c.*, ${HEARTS} FROM comments c WHERE scope = 'book' AND status = 'visible'
       AND (parent_id IS NULL OR EXISTS (SELECT 1 FROM comments p WHERE p.id = c.parent_id AND p.status = 'visible'))
     ORDER BY created_at DESC LIMIT ?`, limit).map(toPublic);
}

/** Passage threads placed on the current text; the ones whose passage was cut are left out. */
export function passageThreads(story: Story = currentStory().story): PassageThread[] {
  const rows = db().all<CommentRow>(`SELECT c.*, ${HEARTS} FROM comments c WHERE scope = 'passage' AND status = 'visible' ORDER BY created_at`);
  const threads = new Map<string, PassageThread>();
  const roots = new Set(rows.filter((r) => !r.parent_id).map((r) => r.id));
  for (const r of rows) {
    if (r.parent_id && !roots.has(r.parent_id)) continue;
    const at = locate(story, { blockId: r.block_id!, start: r.start_at!, end: r.end_at!, quote: r.quote! });
    if (!at) continue;
    const key = `${at.blockId}:${at.start}:${at.end}`;
    if (!threads.has(key)) threads.set(key, { ...at, comments: [] });
    threads.get(key)!.comments.push(toPublic(r));
  }
  return [...threads.values()];
}

/** Hides the message once enough different readers have reported it, until someone reviews it. */
export function report(id: number, visitor: string, reason = ""): void {
  const row = db().get<CommentRow>("SELECT * FROM comments WHERE id = ? AND status = 'visible' AND staff = 0", id);
  if (!row) return;
  db().run("INSERT INTO reports (comment_id, visitor, created_at, reason) VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING", id, visitor, Date.now(), reason);
  const { n } = db().get<{ n: number }>("SELECT count(*) AS n FROM reports WHERE comment_id = ? AND created_at > ?", id, row.reviewed_at ?? 0)!;
  if (n >= getSettings().reportsToHide) db().run("UPDATE comments SET status = 'hidden', reason = ? WHERE id = ?", `signalé par ${n} lecteurs`, id);
}

/** Hearts one address may leave on one message: enough for a home, too few to push a message forward. */
const HOME = 5;
export function heart(id: number, reader: string, visitor: string, on: boolean): number {
  if (!db().get("SELECT 1 FROM comments WHERE id = ? AND status = 'visible'", id)) throw new CommentError("Ce message n’existe plus.");
  if (isBanned(visitor)) throw new CommentError("Ce cœur n’a pas pu être envoyé.");
  const mark = heartOf(id, reader);
  db().tx(() => {
    if (!on) db().run("DELETE FROM hearts WHERE comment_id = ? AND reader = ?", id, mark);
    else if (db().get<{ n: number }>("SELECT count(*) AS n FROM hearts WHERE comment_id = ? AND visitor = ? AND reader <> ?", id, visitor, mark)!.n >= HOME) throw new CommentError("Déjà beaucoup de cœurs d’ici sur ce message.");
    else db().run("INSERT INTO hearts VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING", id, mark, visitor, Date.now());
  });
  return db().get<{ n: number }>("SELECT count(*) AS n FROM hearts WHERE comment_id = ?", id)!.n;
}

export const isBanned = (visitor: string) => !!db().get("SELECT 1 FROM bans WHERE visitor = ?", visitor);
export function ban(commentId: number): void {
  db().tx(() => {
    const c = db().get<CommentRow>("SELECT * FROM comments WHERE id = ?", commentId);
    if (!c?.visitor) return;
    db().run("INSERT INTO bans VALUES (?, ?, ?) ON CONFLICT DO NOTHING", c.visitor, c.name, Date.now());
    db().run("UPDATE comments SET status = 'hidden', reason = 'auteur bloqué', reviewed_at = ? WHERE visitor = ? AND status = 'visible'", Date.now(), c.visitor);
  });
}
export const unban = (visitor: string) => db().run("DELETE FROM bans WHERE visitor = ?", visitor);
export const listBans = () => db().all<{ visitor: string; name: string; created_at: number }>("SELECT * FROM bans ORDER BY created_at DESC");

export type ModerationFilter = "attention" | "visible" | "hidden" | "all";
export type ModerationRow = CommentRow & { hearts: number; reports: number; reasons: string[]; banned: number };
const ATTENTION = "((c.status = 'hidden' AND c.reviewed_at IS NULL) OR EXISTS (SELECT 1 FROM reports r WHERE r.comment_id = c.id AND r.created_at > coalesce(c.reviewed_at, 0)))";
export function moderationList(filter: ModerationFilter, search = "", page = 0, size = 40): ModerationRow[] {
  const where = { attention: ATTENTION, visible: "c.status = 'visible'", hidden: "c.status = 'hidden'", all: "1" }[filter];
  const rows = db().all<Omit<ModerationRow, "reasons"> & { reasons: string }>(
    `SELECT c.*, (SELECT count(*) FROM reports r WHERE r.comment_id = c.id AND r.created_at > coalesce(c.reviewed_at, 0)) AS reports, ${HEARTS},
       (SELECT json_group_array(r.reason ORDER BY r.created_at) FROM reports r WHERE r.comment_id = c.id AND r.reason <> '' AND r.created_at > coalesce(c.reviewed_at, 0)) AS reasons,
       EXISTS (SELECT 1 FROM bans b WHERE b.visitor = c.visitor) AS banned
     FROM comments c WHERE ${where} AND (?1 = '' OR instr(lower(c.name || ' ' || c.body), lower(?1)) > 0) ORDER BY c.created_at DESC LIMIT ?2 OFFSET ?3`,
    search, size, page * size);
  return rows.map((r) => ({ ...r, reasons: JSON.parse(r.reasons) as string[] }));
}
export const attentionCount = () => db().get<{ n: number }>(`SELECT count(*) AS n FROM comments c WHERE ${ATTENTION}`)!.n;
export const setStatus = (id: number, status: "visible" | "hidden") =>
  db().run("UPDATE comments SET status = ?, reason = CASE WHEN ? = 'visible' THEN '' ELSE 'masqué à la main' END, reviewed_at = ? WHERE id = ?", status, status, Date.now(), id);
export const deleteComment = (id: number) => db().run("DELETE FROM comments WHERE id = ?", id);

/** Marks tied to an address are erased after a year. */
export function forgetOldMarks(now = Date.now()): void {
  const limit = now - 365 * 864e5;
  db().run("UPDATE comments SET visitor = NULL WHERE visitor IS NOT NULL AND created_at < ?", limit);
  db().run("UPDATE perfumes SET visitor = NULL WHERE visitor IS NOT NULL AND created_at < ?", limit);
  db().run("UPDATE hearts SET visitor = NULL WHERE visitor IS NOT NULL AND created_at < ?", limit);
  db().run("DELETE FROM reports WHERE created_at < ?", limit);
  db().run("DELETE FROM bans WHERE created_at < ?", limit);
}
