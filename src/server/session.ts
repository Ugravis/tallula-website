import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { closeSession, deviceMark, isKnownDevice, openSession, SESSION_DAYS, userOf, type User } from "./auth";

const LIVE = process.env.PRODUCTION === "true";
// The __Host- prefix makes browsers refuse a cookie planted by another subdomain
const COOKIE = `${LIVE ? "__Host-" : ""}tallula_session`;
const DEVICE = `${LIVE ? "__Host-" : ""}tallula_device`;
const OPTIONS = { httpOnly: true, sameSite: "strict", secure: LIVE, path: "/" } as const;

export const currentUser = cache(async (): Promise<User | null> => userOf((await cookies()).get(COOKIE)?.value));
/** Every admin page and action starts here. */
export async function requireUser(): Promise<User> {
  return (await currentUser()) ?? redirect("/admin/connexion");
}
export async function signIn(user: User): Promise<void> {
  const jar = await cookies();
  jar.set(COOKIE, openSession(user.id), { ...OPTIONS, maxAge: SESSION_DAYS * 86400 });
  jar.set(DEVICE, deviceMark(user.name), { ...OPTIONS, maxAge: 365 * 86400 });
}
export const fromKnownDevice = async (name: string) => isKnownDevice(name, (await cookies()).get(DEVICE)?.value);
export async function signOut(): Promise<void> {
  const jar = await cookies();
  const t = jar.get(COOKIE)?.value;
  if (t) closeSession(t);
  jar.set(COOKIE, "", { ...OPTIONS, maxAge: 0 });
}
