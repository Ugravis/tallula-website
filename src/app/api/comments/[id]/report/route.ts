import { z } from "zod";
import { REASON_MAX, REASONS, type Reason } from "@/lib/report";
import { oneLine, report } from "@/server/comments";
import { fail, readJson } from "@/server/http";
import { allow, visitorOf } from "@/server/visitor";

const Body = z.object({ reason: z.enum(Object.keys(REASONS) as [Reason, ...Reason[]]), detail: oneLine(REASON_MAX, 3).optional() }).refine((b) => b.reason !== "autre" || b.detail);

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const body = await readJson(request, Body);
  if ("refusal" in body) return body.refusal;
  const id = Number((await params).id);
  if (!Number.isInteger(id)) return fail(404, "Message introuvable.");
  const visitor = visitorOf(request.headers);
  if (!allow(`r:${visitor}`, 15, 36e5)) return fail(429, "Trop de signalements d’un coup.");
  const { reason, detail } = body.data;
  report(id, visitor, reason === "autre" ? detail! : REASONS[reason]);
  return Response.json({ ok: true });
}
