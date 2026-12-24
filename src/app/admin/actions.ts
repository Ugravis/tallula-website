"use server";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { PageKey } from "@/content/texts";
import { SITE_URL } from "@/lib/site";
import { StoryError, storyToSource } from "@/lib/story";
import { acceptInvite, changePassword, invite, listAccess, login, MIN_PASSWORD, removeAccess, setSignature } from "@/server/auth";
import { addComment, ban, CommentError, deleteComment, setStatus, unban } from "@/server/comments";
import { deletePerfume, setPerfumeHidden } from "@/server/perfumes";
import { requireUser, signIn, signOut } from "@/server/session";
import { saveSettings, Settings } from "@/server/settings";
import { getVersion, saveStory, StaleVersionError } from "@/server/story-repo";
import { isPage, saveTexts, textPast } from "@/server/texts";
import { addressOf, allow, visitorOf } from "@/server/visitor";

export type Result = { ok: boolean; message: string; link?: string; version?: number };
const yes = (message: string, more: Partial<Result> = {}): Result => ({ ok: true, message, ...more });
const no = (message: string): Result => ({ ok: false, message });
const Id = z.number().int().positive();
const text = (f: FormData, k: string) => String(f.get(k) ?? "");

// --- Access

export async function enter(_: Result | null, form: FormData): Promise<Result> {
  const h = await headers();
  const name = text(form, "nom").slice(0, 80);
  if (!allow(`login:${visitorOf(h)}`, 8, 9e5) || !allow(`login-name:${name.toLowerCase()}`, 20, 9e5)) return no("Trop d’essais. Réessayez dans un quart d’heure.");
  const user = await login(name, text(form, "motdepasse").slice(0, 200));
  if (!user) return no("Nom ou mot de passe incorrect.");
  await signIn(user);
  redirect("/admin");
}
export async function accept(token: string, _: Result | null, form: FormData): Promise<Result> {
  if (!allow(`invite:${addressOf(await headers())}`, 20, 9e5)) return no("Trop d’essais. Réessayez dans un quart d’heure.");
  const password = text(form, "motdepasse").slice(0, 200);
  if (password.length < MIN_PASSWORD) return no(`Il faut au moins ${MIN_PASSWORD} caractères.`);
  if (password !== text(form, "encore")) return no("Les deux saisies sont différentes.");
  const user = await acceptInvite(String(token), password);
  if (!user) return no("Ce lien a expiré ou a déjà servi. Demandez-en un nouveau.");
  await signIn(user);
  redirect("/admin");
}
export async function leave(): Promise<void> {
  await signOut();
  redirect("/admin/connexion");
}
export async function newPassword(_: Result | null, form: FormData): Promise<Result> {
  const user = await requireUser();
  if (!allow(`password:${user.id}`, 8, 9e5)) return no("Trop d’essais. Réessayez dans un quart d’heure.");
  const next = text(form, "nouveau").slice(0, 200);
  if (next.length < MIN_PASSWORD) return no(`Il faut au moins ${MIN_PASSWORD} caractères.`);
  if (!(await changePassword(user, text(form, "actuel").slice(0, 200), next))) return no("Le mot de passe actuel est incorrect.");
  await signIn(user);
  return yes("Mot de passe changé. Les autres appareils sont déconnectés.");
}
export async function sendInvite(_: Result | null, form: FormData): Promise<Result> {
  await requireUser();
  const name = text(form, "nom").replace(/\s+/g, " ").trim();
  if (name.length < 2 || name.length > 40) return no("Donnez un nom de 2 à 40 caractères.");
  const link = `${SITE_URL}/admin/invitation/${invite(name)}`;
  revalidatePath("/admin/reglages");
  return yes(`Lien pour ${name}, valable sept jours et une seule fois. Il ne sera plus affiché.`, { link });
}
export async function dropAccess(id: number): Promise<Result> {
  const user = await requireUser();
  if (Id.parse(id) === user.id) return no("Vous ne pouvez pas retirer votre propre accès.");
  removeAccess(id);
  revalidatePath("/admin/reglages");
  return yes("Accès retiré.");
}
export async function sign(_: Result | null, form: FormData): Promise<Result> {
  const user = await requireUser();
  const signature = text(form, "signature").trim();
  if (signature && listAccess().some((a) => a.id !== user.id && a.signature.toLowerCase() === signature.toLowerCase())) return no("Cette signature est déjà prise.");
  setSignature(user.id, signature);
  revalidatePath("/admin", "layout");
  return yes("Signature enregistrée. Aucun lecteur ne pourra la prendre comme pseudo.");
}

// --- Story and texts

export async function writeStory(source: string, basedOn: number, note: string): Promise<Result> {
  const user = await requireUser();
  const input = z.object({ source: z.string().min(1).max(400_000), basedOn: z.number().int(), note: z.string().max(200) }).safeParse({ source, basedOn, note });
  if (!input.success) return no("Le récit est vide ou trop long.");
  try {
    const version = saveStory(source, user.name, note.trim(), basedOn);
    revalidatePath("/", "layout");
    return yes(version === basedOn ? "Rien n’a changé." : "Enregistré et publié.", { version });
  } catch (e) {
    if (e instanceof StaleVersionError) return no("Quelqu’un a enregistré une autre version entre-temps. Copiez vos changements, puis rechargez la page.");
    if (e instanceof StoryError) return no(e.message);
    throw e;
  }
}
export async function restoreVersion(id: number): Promise<Result> {
  const user = await requireUser();
  const old = getVersion(Id.parse(id));
  if (!old) return no("Cette version n’existe pas.");
  saveStory(storyToSource(old.story), user.name, `Retour à la version ${id}`);
  revalidatePath("/", "layout");
  return yes("Cette version est de nouveau en ligne.");
}
export async function writeTexts(page: PageKey, values: Record<string, string>): Promise<Result> {
  const user = await requireUser();
  if (!isPage(page)) return no("Page inconnue.");
  const input = z.record(z.string().max(60), z.string().max(6000)).safeParse(values);
  if (!input.success) return no("Un des textes est trop long.");
  const n = saveTexts(page, input.data, user.name);
  revalidatePath("/", "layout");
  return yes(n === 0 ? "Rien n’a changé." : n === 1 ? "Un texte enregistré et publié." : `${n} textes enregistrés et publiés.`);
}
export async function pastOf(page: PageKey, key: string) {
  await requireUser();
  return isPage(page) ? textPast(page, String(key)) : [];
}

// --- Moderation

const done = (message: string) => {
  revalidatePath("/admin", "layout");
  return yes(message);
};
export async function show(id: number) { await requireUser(); setStatus(Id.parse(id), "visible"); return done("Message publié."); }
export async function hide(id: number) { await requireUser(); setStatus(Id.parse(id), "hidden"); return done("Message masqué."); }
export async function erase(id: number) { await requireUser(); deleteComment(Id.parse(id)); return done("Message supprimé."); }
export async function block(id: number) { await requireUser(); ban(Id.parse(id)); return done("Lecteur bloqué, ses messages sont masqués."); }
export async function unblock(visitor: string) { await requireUser(); unban(String(visitor)); return done("Lecteur débloqué. Ses messages restent masqués."); }
export async function showPerfume(id: number) { await requireUser(); setPerfumeHidden(Id.parse(id), false); return done("Parfum visible."); }
export async function hidePerfume(id: number) { await requireUser(); setPerfumeHidden(Id.parse(id), true); return done("Parfum masqué."); }
export async function erasePerfume(id: number) { await requireUser(); deletePerfume(Id.parse(id)); return done("Parfum supprimé."); }
export async function reply(parentId: number, _: Result | null, form: FormData): Promise<Result> {
  const user = await requireUser();
  if (!user.signature) return no("Choisissez d’abord votre signature publique dans les réglages.");
  const body = text(form, "reponse").trim();
  if (body.length < 2 || body.length > 1500) return no("Écrivez entre 2 et 1 500 caractères.");
  try {
    addComment({ name: user.signature, body, parentId: Id.parse(parentId) }, null, true);
  } catch (e) {
    if (e instanceof CommentError) return no(e.message);
    throw e;
  }
  return done("Réponse publiée.");
}

// --- Settings

export async function writeSettings(_: Result | null, form: FormData): Promise<Result> {
  await requireUser();
  const input = Settings.safeParse({
    instagram: text(form, "instagram").trim().replace(/^@|^https:\/\/(www\.)?instagram\.com\/|\/$/g, ""),
    creditName: text(form, "creditName").trim(),
    creditUrl: text(form, "creditUrl").trim(),
    commentsOpen: form.has("commentsOpen"),
    perfumesOpen: form.has("perfumesOpen"),
    blockedWords: text(form, "blockedWords"),
    reportsToHide: Number(text(form, "reportsToHide")),
    host: text(form, "host").trim(),
    contact: text(form, "contact").trim(),
  });
  if (!input.success) {
    const names: Record<string, string> = { instagram: "le compte Instagram", creditUrl: "le lien du crédit (https://…)", reportsToHide: "le nombre de signalements" };
    return no(`À corriger : ${names[String(input.error.issues[0]?.path[0])] ?? "un champ est trop long"}.`);
  }
  saveSettings(input.data);
  revalidatePath("/", "layout");
  return yes("Réglages enregistrés.");
}
