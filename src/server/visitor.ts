import "server-only";
import { createHmac } from "node:crypto";
import { secret } from "./settings";

/** Address of the caller. The last entry is the one written by our own proxy (or by Next itself), so it cannot be forged through it. */
export const addressOf = (h: Headers) => network(h.get("x-forwarded-for")?.split(",").at(-1)?.trim() || "unknown");

/** One home or phone owns a whole /64 of IPv6 addresses: they count as one caller. */
export function network(address: string): string {
  const v4 = /(?:^|:)(\d+\.\d+\.\d+\.\d+)$/.exec(address);
  if (v4) return v4[1]!;
  if (!address.includes(":")) return address;
  const [head, tail] = address.toLowerCase().split("::") as [string, string | undefined];
  const start = head ? head.split(":") : [];
  const end = tail ? tail.split(":") : [];
  const all = tail === undefined ? start : [...start, ...Array<string>(Math.max(0, 8 - start.length - end.length)).fill("0"), ...end];
  return all.slice(0, 4).map((g) => g.replace(/^0+(?=.)/, "")).join(":");
}

const mark = (...parts: string[]) => createHmac("sha256", secret()).update(parts.join("|")).digest("base64url").slice(0, 16);

/** Lasting mark used against abuse only; the address itself is never stored. */
export const visitorOf = (h: Headers) => mark("visitor", addressOf(h));
/** Mark of one heart: it differs on every message, so the hearts of a reader cannot be put together. */
export const heartOf = (commentId: number, reader: string) => mark("heart", String(commentId), reader);
/** Audience mark: changes every day, so nobody can be followed from one day to the next. */
export const dailyVisitorOf = (h: Headers, day: string) => mark("day", day, addressOf(h), h.get("user-agent") ?? "");

export const parisDay = (d = new Date()) => d.toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });
export const parisHour = (d = new Date()) => Number(d.toLocaleTimeString("sv-SE", { timeZone: "Europe/Paris" }).slice(0, 2));

const hits = new Map<string, number[]>();
let swept = 0;
/** Sliding window kept in memory. True when the call is allowed. */
export function allow(key: string, max: number, windowMs: number, now = Date.now()): boolean {
  if (hits.size > 5000 && now - swept > 6e4) {
    swept = now;
    for (const [k, t] of hits) if ((t.at(-1) ?? 0) < now - 36e5) hits.delete(k);
  }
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
