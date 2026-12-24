import { portrait } from "@/server/portrait";

export function GET() {
  const image = portrait();
  if (!image) return new Response(null, { status: 404 });
  return new Response(image, { headers: { "Content-Type": "image/avif", "Cache-Control": "public, max-age=31536000, immutable" } });
}
