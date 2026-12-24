import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return { name: "Tallula, une nouvelle à lire en ligne", short_name: "Tallula", lang: "fr", start_url: "/", display: "standalone", background_color: "#05070d", theme_color: "#05070d", icons: [{ src: "/icon-512.png", sizes: "512x512", type: "image/png" }, { src: "/icon-192.png", sizes: "192x192", type: "image/png" }] };
}
