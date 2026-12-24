import { JsonLd } from "@/components/json-ld";
import { HiddenCat } from "@/features/cats/hidden-cat";
import { Portrait } from "@/components/portrait";
import { Lamp } from "@/components/lamp";
import { Inline, Rich } from "@/components/rich";
import { Themed } from "@/components/themed";
import css from "@/features/legal/author.module.css";
import { crumbsLd, pageMeta } from "@/lib/seo";
import { getSettings } from "@/server/settings";
import { portraitUrl } from "@/server/portrait";
import { getTexts } from "@/server/texts";

export const metadata = pageMeta("L’autrice", "J’ai écrit Tallula et j’ai choisi l’anonymat. Quelques mots sur moi, et où me lire ailleurs.", "/autrice");

export default function Page() {
  const t = getTexts("autrice");
  const { instagram } = getSettings();
  const portrait = portraitUrl();
  return (
    <div className={`wrap ${css.page}`}>
      <JsonLd data={crumbsLd("L’autrice", "/autrice")} />
      <div className={css.words}>
        <h1>{t.titre}</h1>
        <div className="lede prose"><Rich text={t.texte} /></div>
        {instagram && <><p><Inline text={t.instagram} /></p><a className="btn" href={`https://www.instagram.com/${instagram}/`} rel="me noopener" target="_blank">@{instagram}<span className="sr"> sur Instagram (nouvel onglet)</span></a></>}
      </div>
      <Lamp className={css.view}>{portrait ? <Portrait src={portrait} alt="Mon image de profil : une grotte rose et violette, en papier vitrail." eager /> : <Themed name="parfum" alt="Un flacon de parfum dont l’étiquette est restée vierge." sizes="(min-width: 900px) 50vw, 100vw" />}<HiddenCat id="autrice" pose="assis" glass style={{ right: "9%", bottom: "2%", width: "11%", height: "auto" }} /></Lamp>
    </div>
  );
}
