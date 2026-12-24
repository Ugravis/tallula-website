import type { Metadata } from "next";
import { Roofs } from "@/features/roofs/roofs";
import { day } from "@/lib/format";
import { moonAt } from "@/lib/moon";
import { bookComments } from "@/server/comments";
import { currentUser } from "@/server/session";
import { getTexts } from "@/server/texts";

export const metadata: Metadata = { title: "Les toits", robots: { index: false, follow: false } };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const now = new Date();
  const moon = moonAt(now);
  // Signed-in editors can look at the moonless scene any day: /les-toits?lune=nouvelle
  const preview = (await searchParams).lune === "nouvelle" && (await currentUser()) !== null;
  const words = bookComments(200).filter((c) => !c.parentId).map(({ id, name, body, hearts }) => ({ id, name, hearts, body: body.length > 110 ? `${body.slice(0, 110).trimEnd()}…` : body }));
  // The scene opens a day and a half before the exact new moon
  const next = new Date(moon.nextDark.getTime() - 1.5 * 864e5);
  return <Roofs phase={moon.phase} moonName={moon.name} words={words} dark={moon.dark || preview} next={day(next)} days={Math.max(1, Math.round((next.getTime() - now.getTime()) / 864e5))} texts={getTexts("toits")} />;
}
