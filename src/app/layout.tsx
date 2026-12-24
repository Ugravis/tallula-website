import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible_Next, Bellefair, Newsreader } from "next/font/google";
import { headers } from "next/headers";
import { BOOT } from "@/lib/boot";
import { SITE_URL, IS_PUBLIC } from "@/lib/site";
import "./globals.css";

const title = Bellefair({ weight: "400", subsets: ["latin"], variable: "--font-title", display: "swap" });
// Four declarations of one family: only the plain weight, the one every page opens with, is fetched ahead
const body = Newsreader({ weight: "400", subsets: ["latin"], variable: "--font-body", display: "swap" });
const medium = Newsreader({ weight: "500", subsets: ["latin"], variable: "--font-medium", display: "swap", preload: false });
const bold = Newsreader({ weight: ["600", "700"], subsets: ["latin"], variable: "--font-bold", display: "swap", preload: false });
const italic = Newsreader({ weight: "400", style: "italic", subsets: ["latin"], variable: "--font-italic", display: "swap", preload: false });
const clear = Atkinson_Hyperlegible_Next({ subsets: ["latin"], style: ["normal", "italic"], variable: "--font-clear", display: "swap", preload: false });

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
    <html lang="fr" data-theme="nuit" data-scroll-behavior="smooth" className={`${title.variable} ${body.variable} ${medium.variable} ${bold.variable} ${italic.variable} ${clear.variable}`} suppressHydrationWarning>
      <head><script nonce={nonce} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: BOOT }} /></head>
      <body>{children}</body>
    </html>
  );
}
