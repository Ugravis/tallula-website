import "server-only";
import { createHmac } from "node:crypto";
import { secret } from "./settings";

/** Address of the caller. The last entry is the one written by our own proxy (or by Next itself), so it cannot be forged through it. */
export const addressOf = (h: Headers) => h.get("x-forwarded-for")?.split(",").at(-1)?.trim() || "unknown";

const mark = (...parts: string[]) => createHmac("sha256", secret()).update(parts.join("|")).digest("base64url").slice(0, 16);

/** Lasting mark used against abuse only; the address itself is never stored. */
export const visitorOf = (h: Headers) => mark("visitor", addressOf(h));
/** Audience mark: changes every day, so nobody can be followed from one day to the next. */
export const dailyVisitorOf = (h: Headers, day: string) => mark("day", day, addressOf(h), h.get("user-agent") ?? "");

export const parisDay = (d = new Date()) => d.toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });
export const parisHour = (d = new Date()) => Number(d.toLocaleTimeString("sv-SE", { timeZone: "Europe/Paris" }).slice(0, 2));

const hits = new Map<string, number[]>();
/** Sliding window kept in memory. True when the call is allowed. */
export function allow(key: string, max: number, windowMs: number, now = Date.now()): boolean {
  if (hits.size > 5000) for (const [k, t] of hits) if ((t.at(-1) ?? 0) < now - 36e5) hits.delete(k);
  const recent = (hits.get(key) ?? []).filter((t) => t > now - windowMs);
  if (recent.length >= max) {
    hits.set(key, recent);
    return false;
  }
  hits.set(key, [...recent, now]);
  return true;
}

/** Cross-site requests are refused: our own pages always send a matching Origin. */
export function sameOrigin(h: Headers): boolean {
  const origin = h.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host === (h.get("x-forwarded-host") ?? h.get("host"));
  } catch {
    return false;
  }
}
