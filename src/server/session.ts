import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { closeSession, openSession, SESSION_DAYS, userOf, type User } from "./auth";

const COOKIE = "tallula_session";

export const currentUser = cache(async (): Promise<User | null> => userOf((await cookies()).get(COOKIE)?.value));
/** Every admin page and action starts here. */
export async function requireUser(): Promise<User> {
  return (await currentUser()) ?? redirect("/admin/connexion");
}
export async function signIn(user: User): Promise<void> {
  (await cookies()).set(COOKIE, openSession(user.id), { httpOnly: true, sameSite: "strict", secure: process.env.PRODUCTION === "true", path: "/", maxAge: SESSION_DAYS * 86400 });
}
export async function signOut(): Promise<void> {
  const jar = await cookies();
  const t = jar.get(COOKIE)?.value;
  if (t) closeSession(t);
  jar.delete(COOKIE);
}
