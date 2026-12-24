import "server-only";
import type { z } from "zod";
import { CommentError } from "./comments";
import { sameOrigin } from "./visitor";

export const fail = (status: number, error: string) => Response.json({ error }, { status });

/** Reads a small JSON body sent by our own pages, or answers with the reason of the refusal. */
export async function readJson<T extends z.ZodType>(request: Request, schema: T, max = 8000): Promise<{ data: z.infer<T> } | { refusal: Response }> {
  if (!sameOrigin(request.headers)) return { refusal: fail(403, "Requête refusée.") };
  if (Number(request.headers.get("content-length") ?? 0) > max) return { refusal: fail(413, "Message trop long.") };
  const text = await request.text();
  if (text.length > max) return { refusal: fail(413, "Message trop long.") };
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return { refusal: fail(400, "Requête illisible.") };
  }
  const parsed = schema.safeParse(body);
  return parsed.success ? { data: parsed.data } : { refusal: fail(400, "Vérifiez les champs, quelque chose manque ou dépasse.") };
}
export function answer(work: () => unknown): Response {
  try {
    return Response.json(work());
  } catch (e) {
    if (e instanceof CommentError) return fail(422, e.message);
    throw e;
  }
}
