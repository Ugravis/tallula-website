import { JsonLd } from "@/components/json-ld";
import { Lamp } from "@/components/lamp";
import { Inline, Rich } from "@/components/rich";
import { Themed } from "@/components/themed";
import css from "@/features/legal/author.module.css";
import { crumbsLd, pageMeta } from "@/lib/seo";
import { getSettings } from "@/server/settings";
import { getTexts } from "@/server/texts";

export const metadata = pageMeta("L’autrice", "J’ai écrit Tallula et j’ai choisi l’anonymat. Quelques mots sur moi, et où me lire ailleurs.", "/autrice");

export default function Page() {
  const t = getTexts("autrice");
  const { instagram } = getSettings();
  return (
    <div className={`wrap ${css.page}`}>
      <JsonLd data={crumbsLd("L’autrice", "/autrice")} />
      <div className={css.words}>
        <h1>{t.titre}</h1>
        <div className="lede prose"><Rich text={t.texte} /></div>
        {instagram && <><p><Inline text={t.instagram} /></p><a className="btn" href={`https://www.instagram.com/${instagram}/`} rel="me noopener" target="_blank">@{instagram}<span className="sr"> sur Instagram (nouvel onglet)</span></a></>}
      </div>
      <Lamp className={css.view}><Themed name="parfum" alt="Un flacon de parfum dont l’étiquette est restée vierge." sizes="(min-width: 900px) 50vw, 100vw" /></Lamp>
    </div>
  );
}
