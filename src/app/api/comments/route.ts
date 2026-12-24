import { z } from "zod";
import { addComment, NewComment, passageThreads } from "@/server/comments";
import { answer, fail, readJson } from "@/server/http";
import { currentUser } from "@/server/session";
import { allow, visitorOf } from "@/server/visitor";

export const dynamic = "force-dynamic";
/** `site` is a trap field no human sees; `elapsed` is the time spent on the form. */
const Body = NewComment.extend({ site: z.string().max(200).default(""), elapsed: z.number().min(0) });

export const GET = () => Response.json(passageThreads(), { headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  const body = await readJson(request, Body);
  if ("refusal" in body) return body.refusal;
  const { site, elapsed, ...input } = body.data;
  const user = await currentUser();
  if (!user && (site || elapsed < 2000)) return fail(422, "Votre message est parti trop vite. Attendez un instant et réessayez.");
  const visitor = visitorOf(request.headers);
  if (!user && (!allow(`c1:${visitor}`, 4, 6e4) || !allow(`c2:${visitor}`, 20, 36e5))) return fail(429, "Beaucoup de messages d’un coup. Revenez dans quelques minutes.");
  return answer(() => addComment(user ? { ...input, name: user.signature || input.name } : input, user ? null : visitor, !!user));
}
