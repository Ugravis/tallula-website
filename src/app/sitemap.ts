import type { MetadataRoute } from "next";
import { LEGAL, NAV } from "@/content/nav";
import { absolute } from "@/lib/site";
import { currentStory } from "@/server/story-repo";

export const dynamic = "force-dynamic";
export default function sitemap(): MetadataRoute.Sitemap {
  const { updatedAt } = currentStory();
  const lastModified = updatedAt ? new Date(updatedAt) : undefined;
  return [
    { url: absolute("/"), lastModified, priority: 1 },
    ...NAV.map((l) => ({ url: absolute(l.href), ...(l.href === "/recit" ? { lastModified, priority: 1 } : { priority: 0.7 }) })),
    ...LEGAL.map((l) => ({ url: absolute(l.href), priority: 0.2 })),
  ];
}
