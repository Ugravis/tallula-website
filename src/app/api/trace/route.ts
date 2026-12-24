import { record, Trace } from "@/server/audience";
import { readJson } from "@/server/http";
import { currentUser } from "@/server/session";
import { upkeep } from "@/server/upkeep";
import { allow, visitorOf } from "@/server/visitor";

export async function POST(request: Request) {
  const body = await readJson(request, Trace, 1000);
  if ("refusal" in body) return body.refusal;
  if (allow(`t:${visitorOf(request.headers)}`, 120, 6e4) && !(await currentUser())) record(body.data, request.headers);
  upkeep();
  return new Response(null, { status: 204 });
}
