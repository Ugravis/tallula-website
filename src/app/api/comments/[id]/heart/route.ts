import { z } from "zod";
import { heart } from "@/server/comments";
import { answer, fail, readJson } from "@/server/http";
import { allow, visitorOf } from "@/server/visitor";

/** `reader` is drawn at random by the browser: it lets a heart be taken back, and two readers of one home each give theirs. */
const Body = z.object({ reader: z.string().regex(/^[\w-]{16,40}$/), on: z.boolean() });

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const body = await readJson(request, Body);
  if ("refusal" in body) return body.refusal;
  const id = Number((await params).id);
  if (!Number.isInteger(id)) return fail(404, "Message introuvable.");
  const visitor = visitorOf(request.headers);
  if (!allow(`h1:${visitor}`, 30, 6e4) || !allow(`h2:${visitor}`, 200, 36e5)) return fail(429, "Beaucoup de cœurs d’un coup. Revenez dans quelques minutes.");
  return answer(() => ({ hearts: heart(id, body.data.reader, visitor, body.data.on) }));
}
