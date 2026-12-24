import "server-only";
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { db } from "./db";

const scryptAsync = promisify(scrypt) as (p: string, s: Buffer, n: number, o: object) => Promise<Buffer>;
let queue: Promise<unknown> = Promise.resolve();
/** One at a time: each takes 64 MB, and a burst of sign-in attempts must not exhaust a small server. */
const derive: typeof scryptAsync = (...args) => {
  const next = queue.then(() => scryptAsync(...args));
  queue = next.catch(() => {});
  return next;
};
const COST = { N: 2 ** 16, r: 8, p: 1, maxmem: 128 * 1024 * 1024 };
const DAY = 864e5;
export const SESSION_DAYS = 14;
export const MIN_PASSWORD = 12;

export type User = { id: number; name: string; signature: string };
const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const token = () => randomBytes(32).toString("base64url");

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  return `${salt.toString("base64")}.${(await derive(password.normalize("NFKC"), salt, 32, COST)).toString("base64")}`;
}
async function matches(password: string, stored: string): Promise<boolean> {
  const [salt, key] = stored.split(".").map((p) => Buffer.from(p, "base64"));
  return timingSafeEqual(await derive(password.normalize("NFKC"), salt!, 32, COST), key!);
}

/** Creates (or resets) an access and returns a one-time token: the person picks their own password. */
export function invite(name: string, days = 7): string {
  const t = token();
  db().run(
    `INSERT INTO users (name, invite_hash, invite_expires, created_at) VALUES (?, ?, ?, ?)
     ON CONFLICT(name) DO UPDATE SET invite_hash = excluded.invite_hash, invite_expires = excluded.invite_expires`,
    name.trim(), sha(t), Date.now() + days * DAY, Date.now(),
  );
  return t;
}
export const invited = (t: string) => db().get<User>("SELECT id, name, signature FROM users WHERE invite_hash = ? AND invite_expires > ?", sha(t), Date.now()) ?? null;

export async function acceptInvite(t: string, password: string): Promise<User | null> {
  if (password.length < MIN_PASSWORD || !invited(t)) return null;
  const hash = await hashPassword(password);
  return db().tx(() => {
    const user = invited(t);
    if (!user) return null;
    db().run("UPDATE users SET password = ?, invite_hash = NULL, invite_expires = NULL WHERE id = ?", hash, user.id);
    db().run("DELETE FROM sessions WHERE user_id = ?", user.id);
    return user;
  });
}

let decoy: Promise<string> | undefined;
export async function login(name: string, password: string): Promise<User | null> {
  const row = db().get<User & { password: string | null }>("SELECT id, name, signature, password FROM users WHERE name = ?", name.trim());
  // Same work whether the name exists or not
  const ok = await matches(password, row?.password ?? (await (decoy ??= hashPassword(token()))));
  return row?.password && ok ? { id: row.id, name: row.name, signature: row.signature } : null;
}

export function openSession(userId: number): string {
  const t = token();
  db().run("DELETE FROM sessions WHERE expires_at < ?", Date.now());
  db().run("INSERT INTO sessions VALUES (?, ?, ?)", sha(t), userId, Date.now() + SESSION_DAYS * DAY);
  return t;
}
export function userOf(t: string | undefined): User | null {
  if (!t) return null;
  const user = db().get<User>("SELECT u.id, u.name, u.signature FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?", sha(t), Date.now());
  if (user) db().run("UPDATE users SET last_seen = ?1 WHERE id = ?2 AND coalesce(last_seen, 0) < ?1 - 60000", Date.now(), user.id);
  return user ?? null;
}
export const closeSession = (t: string) => db().run("DELETE FROM sessions WHERE token_hash = ?", sha(t));

export type Access = { id: number; name: string; signature: string; active: number; pending: number; last_seen: number | null };
export const listAccess = () =>
  db().all<Access>("SELECT id, name, signature, password IS NOT NULL AS active, coalesce(invite_expires, 0) > ? AS pending, last_seen FROM users ORDER BY id", Date.now());
export const removeAccess = (id: number) => db().run("DELETE FROM users WHERE id = ?", id);
export const setSignature = (id: number, signature: string) => db().run("UPDATE users SET signature = ? WHERE id = ?", signature.trim().slice(0, 40), id);

export async function changePassword(user: User, current: string, next: string): Promise<boolean> {
  if (next.length < MIN_PASSWORD || !(await login(user.name, current))) return false;
  const hash = await hashPassword(next);
  db().tx(() => {
    db().run("UPDATE users SET password = ? WHERE id = ?", hash, user.id);
    db().run("DELETE FROM sessions WHERE user_id = ?", user.id);
  });
  return true;
}
