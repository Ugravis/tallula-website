import type { Metadata } from "next";
import { absolute, SITE_URL } from "./site";
import { readingMinutes } from "./story";

const PUBLISHER = { "@type": "Organization", name: "Tallula", url: SITE_URL };

export const bookLd = (words: number, updatedAt: number) => ({
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "WebSite", "@id": `${SITE_URL}/#site`, url: SITE_URL, name: "Tallula", inLanguage: "fr" },
    {
      "@type": "ShortStory", "@id": `${SITE_URL}/#recit`, name: "Tallula", url: absolute("/recit"), inLanguage: "fr", genre: ["Nouvelle", "Fantastique", "Romance"],
      description: "Une femme accepte de devenir chatte pour approcher l’homme qu’elle aime. Il lui reste quelques lunes avant d’oublier pourquoi.",
      wordCount: words, timeRequired: `PT${readingMinutes(words)}M`, isAccessibleForFree: true, image: absolute("/og.jpg"),
      author: { "@type": "Person", name: "Anonyme" }, publisher: PUBLISHER, ...(updatedAt ? { dateModified: new Date(updatedAt).toISOString() } : {}),
      accessMode: "textual", accessibilityFeature: ["displayTransformability", "structuralNavigation", "highContrastDisplay"],
    },
  ],
});
export const crumbsLd = (name: string, path: string) => ({
  "@context": "https://schema.org", "@type": "BreadcrumbList",
  itemListElement: [{ "@type": "ListItem", position: 1, name: "Accueil", item: SITE_URL }, { "@type": "ListItem", position: 2, name, item: absolute(path) }],
});

/** Title, description, address and share card of a page, written once. */
export const pageMeta = (title: string, description: string, path: string, extra: Metadata = {}): Metadata => ({
  title, description, alternates: { canonical: path },
  openGraph: { title, description, url: path, siteName: "Tallula", locale: "fr_FR", type: "website", images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "Tallula. Une chatte noire aux yeux bleus sur un toit, devant une lune de vitrail." }] },
  ...extra,
});
