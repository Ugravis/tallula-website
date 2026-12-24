import "server-only";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { derive, readHash } from "@/lib/password";
import { db } from "./db";
import { secret } from "./settings";

const DAY = 864e5;
export const SESSION_DAYS = 14;
export const MIN_PASSWORD = 10;

export type User = { id: number; name: string; signature: string };
const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const token = () => randomBytes(32).toString("base64url");

type Account = { name: string; password: string };
/**
 * The two accesses live in the environment (.env): ADMIN_LOGIN and ADMIN_PASSWORD, AUTHOR_LOGIN and AUTHOR_PASSWORD.
 * A password can be given as a hash made by `pnpm password`.
 */
export function accounts(env: Record<string, string | undefined> = process.env): Account[] {
  return ["ADMIN", "AUTHOR"].flatMap((who) => {
    const [name, password] = [env[`${who}_LOGIN`]?.trim(), env[`${who}_PASSWORD`]];
    if (!name || !password) return [];
    if (password.startsWith("scrypt:") ? !readHash(password) : password.length < MIN_PASSWORD) {
      console.warn(`${who}_PASSWORD is a broken hash or is shorter than ${MIN_PASSWORD} characters: this access stays closed.`);
      return [];
    }
    return [{ name, password }];
  });
}
const accountOf = (name: string) => accounts().find((a) => a.name.toLowerCase() === name.trim().toLowerCase());

/** What a typed password must derive to. Kept in memory because deriving is slow and every admin page needs it. */
const expected = new Map<string, { salt: string; key: Buffer }>();
function keyOf({ password }: Account) {
  const id = sha(`${secret()}|${password}`);
  if (!expected.has(id)) expected.set(id, readHash(password) ?? { salt: secret(), key: derive(password, secret()) });
  return expected.get(id)!;
}
/** Changes with the password and says nothing about it: sessions opened under an older one stop working. */
const mark = (account: Account) => createHmac("sha256", secret()).update(keyOf(account).key).digest("hex");

export function login(name: string, password: string): User | null {
  const account = accountOf(name);
  // Same work whether the name exists or not
  const { salt, key } = account ? keyOf(account) : { salt: secret(), key: randomBytes(32) };
  if (!timingSafeEqual(derive(password, salt), key) || !account) return null;
  return db().get<User>(
    `INSERT INTO users (name, password, created_at) VALUES (?, ?, ?)
     ON CONFLICT(name) DO UPDATE SET password = excluded.password RETURNING id, name, signature`,
    account.name, mark(account), Date.now(),
  )!;
}
/** Left in a browser that has signed in once: strangers trying a known name cannot lock its owner out. */
export const deviceMark = (name: string) => createHmac("sha256", secret()).update(`device|${name.trim().toLowerCase()}`).digest("base64url");
export const isKnownDevice = (name: string, value: string | undefined) => !!value && sha(value) === sha(deviceMark(name));

export function openSession(userId: number): string {
  const t = token();
  db().run("DELETE FROM sessions WHERE expires_at < ?", Date.now());
  db().run("INSERT INTO sessions VALUES (?, ?, ?)", sha(t), userId, Date.now() + SESSION_DAYS * DAY);
  return t;
}
export function userOf(t: string | undefined): User | null {
  if (!t) return null;
  const row = db().get<User & { password: string | null }>("SELECT u.id, u.name, u.signature, u.password FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?", sha(t), Date.now());
  const account = row && accountOf(row.name);
  if (!account || row.password !== mark(account)) return null;
  db().run("UPDATE users SET last_seen = ?1 WHERE id = ?2 AND coalesce(last_seen, 0) < ?1 - 60000", Date.now(), row.id);
  return { id: row.id, name: row.name, signature: row.signature };
}
export const closeSession = (t: string) => db().run("DELETE FROM sessions WHERE token_hash = ?", sha(t));

export type Access = { name: string; signature: string; last_seen: number | null };
export function listAccess(): Access[] {
  const known = db().all<Access>("SELECT name, signature, last_seen FROM users");
  return accounts().map(({ name }) => known.find((u) => u.name.toLowerCase() === name.toLowerCase()) ?? { name, signature: "", last_seen: null });
}
export const setSignature = (id: number, signature: string) => db().run("UPDATE users SET signature = ? WHERE id = ?", signature.trim().slice(0, 40), id);
