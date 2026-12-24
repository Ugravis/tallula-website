import { answer, fail, readJson } from "@/server/http";
import { addPerfume, NewPerfume } from "@/server/perfumes";
import { allow, visitorOf } from "@/server/visitor";

export async function POST(request: Request) {
  const body = await readJson(request, NewPerfume, 2000);
  if ("refusal" in body) return body.refusal;
  const visitor = visitorOf(request.headers);
  if (!allow(`p:${visitor}`, 6, 36e5)) return fail(429, "Laissez les autres parfums reposer un peu, puis revenez.");
  return answer(() => addPerfume(body.data, visitor));
}
