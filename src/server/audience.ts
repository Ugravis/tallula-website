import "server-only";
import { z } from "zod";
import { db } from "./db";
import { dailyVisitorOf, parisDay, parisHour } from "./visitor";

export const Trace = z.discriminatedUnion("type", [
  z.object({ type: z.literal("view"), path: z.string().regex(/^\/[\w\-/]{0,80}$/), ref: z.string().max(300), width: z.number().int().min(0).max(20000) }),
  z.object({ type: z.literal("read"), id: z.string().regex(/^[\w-]{8,40}$/), furthest: z.number().min(0).max(100), seconds: z.number().min(0).max(86400) }),
]);

const BOTS = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|lighthouse|headless|curl|wget|python|axios|node-fetch/i;

export function sourceOf(ref: string, host: string): string {
  if (!ref) return "Accès direct";
  let h: string;
  try { h = new URL(ref).hostname.replace(/^(www|m|l|lm|out)\./, ""); } catch { return "Accès direct"; }
  if (h === host.split(":")[0]!.replace(/^www\./, "")) return "";
  const known: [RegExp, string][] = [[/instagram/, "Instagram"], [/google\./, "Google"], [/bing\.com/, "Bing"], [/duckduckgo/, "DuckDuckGo"], [/qwant/, "Qwant"], [/ecosia/, "Ecosia"], [/facebook|fb\.com/, "Facebook"], [/^t\.co$|twitter|^x\.com/, "X"], [/threads/, "Threads"], [/bsky/, "Bluesky"], [/tiktok/, "TikTok"], [/linkedin|lnkd/, "LinkedIn"]];
  return known.find(([r]) => r.test(h))?.[1] ?? h;
}

export function record(t: z.infer<typeof Trace>, h: Headers): void {
  if (h.get("dnt") === "1" || h.get("sec-gpc") === "1" || BOTS.test(h.get("user-agent") ?? "bot")) return;
  const day = parisDay();
  const visitor = dailyVisitorOf(h, day);
  if (t.type === "view") {
    const device = t.width < 640 ? "Mobile" : t.width < 1024 ? "Tablette" : "Ordinateur";
    db().run("INSERT INTO views (day, hour, path, visitor, source, device) VALUES (?, ?, ?, ?, ?, ?)", day, parisHour(), t.path, visitor, sourceOf(t.ref, h.get("host") ?? ""), device);
  } else {
    db().run(
      `INSERT INTO readings VALUES (?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET furthest = max(furthest, excluded.furthest), seconds = max(seconds, excluded.seconds)`,
      t.id, day, visitor, Math.round(t.furthest), Math.round(t.seconds));
  }
}

export type Dashboard = ReturnType<typeof dashboard>;
/** `finished` counts a reading that reached 95 % of the text. A visitor counts once per day. */
export function dashboard(days: number, today = parisDay()) {
  const from = shift(today, 1 - days);
  const before = shift(from, -days);
  const totals = (a: string, b: string) => {
    const v = db().get<{ views: number; visitors: number }>("SELECT count(*) AS views, count(DISTINCT visitor) AS visitors FROM views WHERE day BETWEEN ? AND ?", a, b)!;
    const r = db().get<{ started: number; finished: number; seconds: number }>("SELECT count(*) AS started, coalesce(sum(furthest >= 95), 0) AS finished, coalesce(avg(CASE WHEN seconds > 30 THEN seconds END), 0) AS seconds FROM readings WHERE day BETWEEN ? AND ? AND furthest >= 2", a, b)!;
    return { ...v, ...r };
  };
  const by = (col: "path" | "source" | "device") =>
    db().all<{ label: string; n: number }>(`SELECT ${col} AS label, count(DISTINCT visitor) AS n FROM views WHERE day BETWEEN ? AND ? AND ${col} <> '' GROUP BY 1 ORDER BY 2 DESC, 1 LIMIT 12`, from, today);
  const perDay = new Map(db().all<{ day: string; visitors: number; views: number }>("SELECT day, count(DISTINCT visitor) AS visitors, count(*) AS views FROM views WHERE day BETWEEN ? AND ? GROUP BY day", from, today).map((r) => [r.day, r]));
  const reached = db().all<{ furthest: number }>("SELECT furthest FROM readings WHERE day BETWEEN ? AND ? AND furthest >= 2", from, today).map((r) => r.furthest);
  const hours = Array<number>(24).fill(0);
  for (const r of db().all<{ hour: number; n: number }>("SELECT hour, count(*) AS n FROM views WHERE day BETWEEN ? AND ? GROUP BY hour", from, today)) hours[r.hour] = r.n;
  return {
    from, to: today, now: totals(from, today), previous: totals(before, shift(from, -1)),
    series: Array.from({ length: days }, (_, i) => { const day = shift(from, i); const r = perDay.get(day); return { day, visitors: r?.visitors ?? 0, views: r?.views ?? 0 }; }),
    pages: by("path"), sources: by("source"), devices: by("device"), hours,
    retention: Array.from({ length: 11 }, (_, i) => ({ at: i * 10, share: reached.length ? reached.filter((f) => f >= Math.min(95, i * 10)).length / reached.length : 0 })),
  };
}
export function shift(day: string, by: number): string {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + by);
  return d.toISOString().slice(0, 10);
}
/** Raw audience lines are dropped after 25 months. */
export function forgetOldTraces(today = parisDay()): void {
  const limit = shift(today, -760);
  db().run("DELETE FROM views WHERE day < ?", limit);
  db().run("DELETE FROM readings WHERE day < ?", limit);
}
