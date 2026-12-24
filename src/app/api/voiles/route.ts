import { PRESENCES } from "@/content/texts";
import { getTexts } from "@/server/texts";

export const dynamic = "force-dynamic";
/** What the presences reveal once the story is read. Kept out of the page so that nothing spoils the ending. */
export function GET() {
  const t = getTexts("presences");
  return Response.json(Object.fromEntries(PRESENCES.map((id) => [id, t[`${id}.apres`]]).filter(([, v]) => v)), { headers: { "X-Robots-Tag": "noindex" } });
}
