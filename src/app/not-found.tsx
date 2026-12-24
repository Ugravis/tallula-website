import type { Metadata } from "next";
import Link from "next/link";
import { Inline } from "@/components/rich";
import { Shell } from "@/components/shell";
import { Themed } from "@/components/themed";
import { getTexts } from "@/server/texts";
import css from "./not-found.module.css";

export const metadata: Metadata = { title: "Boutique introuvable", robots: { index: false } };

export default function NotFound() {
  const t = getTexts("introuvable");
  return (
    <Shell count={false}>
      <div className={css.wall}>
        <div className={css.door} aria-hidden="true"><Themed name="porte" alt="" sizes="19rem" widths={[350, 700]} ratio={[7, 10]} /></div>
        <div className={`wrap ${css.words}`}>
          <h1>{t.titre}</h1>
          <p className="lede"><Inline text={t.texte} /></p>
          <p><Link className="btn full" href="/">Rebrousser chemin</Link></p>
        </div>
      </div>
    </Shell>
  );
}
