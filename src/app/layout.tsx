import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible_Next, Bellefair, Newsreader } from "next/font/google";
import { headers } from "next/headers";
import { BOOT } from "@/lib/boot";
import { SITE_URL, IS_PUBLIC } from "@/lib/site";
import "./globals.css";

const title = Bellefair({ weight: "400", subsets: ["latin", "latin-ext"], variable: "--font-title", display: "swap" });
const body = Newsreader({ subsets: ["latin", "latin-ext"], style: ["normal", "italic"], axes: ["opsz"], variable: "--font-body", display: "swap" });
const clear = Atkinson_Hyperlegible_Next({ subsets: ["latin", "latin-ext"], style: ["normal", "italic"], variable: "--font-clear", display: "swap", preload: false });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Tallula, une nouvelle à lire en ligne", template: "%s · Tallula" },
  description: "Une femme accepte de devenir chatte pour approcher l’homme qu’elle aime. Lisez Tallula, une nouvelle fantastique et sensuelle, en texte intégral.",
  applicationName: "Tallula",
  formatDetection: { telephone: false, email: false, address: false },
  robots: IS_PUBLIC ? { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": 160 } } : { index: false, follow: false },
  openGraph: { siteName: "Tallula", locale: "fr_FR", type: "website" },
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#05070d" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <html lang="fr" data-theme="nuit" className={`${title.variable} ${body.variable} ${clear.variable}`} suppressHydrationWarning>
      <head><script nonce={nonce} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: BOOT }} /></head>
      <body>{children}</body>
    </html>
  );
}
