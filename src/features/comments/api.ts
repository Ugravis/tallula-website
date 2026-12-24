"use client";
export type Comment = { id: number; parentId: number | null; name: string; body: string; staff: boolean; at: number; hearts: number };
export type Thread = { blockId: string; start: number; end: number; quote: string; comments: Comment[] };

export class ApiError extends Error {}
export async function post<T>(url: string, body?: object): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body ?? {}) });
  } catch {
    throw new ApiError("La connexion a été coupée. Votre texte est toujours là, réessayez.");
  }
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new ApiError(data.error ?? "Quelque chose n’a pas marché. Réessayez dans un instant.");
  return data;
}
