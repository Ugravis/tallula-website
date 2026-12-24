import { report } from "@/server/comments";
import { fail } from "@/server/http";
import { allow, sameOrigin, visitorOf } from "@/server/visitor";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(request.headers)) return fail(403, "Requête refusée.");
  const id = Number((await params).id);
  if (!Number.isInteger(id)) return fail(404, "Message introuvable.");
  const visitor = visitorOf(request.headers);
  if (!allow(`r:${visitor}`, 15, 36e5)) return fail(429, "Trop de signalements d’un coup.");
  report(id, visitor);
  return Response.json({ ok: true });
}
