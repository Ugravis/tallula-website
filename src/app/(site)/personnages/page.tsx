import { HiddenCat } from "@/features/cats/hidden-cat";
import { Lamp } from "@/components/lamp";
import { PageHead } from "@/components/page-head";
import { Inline } from "@/components/rich";
import { Themed } from "@/components/themed";
import { PRESENCES } from "@/content/texts";
import { VIEW } from "@/features/presences/view";
import { Veil, VeilProvider } from "@/features/presences/veil";
import css from "@/features/presences/presences.module.css";
import { pageMeta } from "@/lib/seo";
import { getTexts } from "@/server/texts";

export const metadata = pageMeta("Les personnages de la nouvelle", "Elle, lui, la chatte, l’enfant, la voisine du 15 : les personnages de Tallula évoqués par un objet, une odeur et un geste.", "/personnages");

export default function Page() {
  const t = getTexts("presences");
  return (
    <>
      <PageHead title="Les personnages" intro={t.intro} path="/personnages" />
      <VeilProvider>
        <ul className={`wrap ${css.list}`}>
          {PRESENCES.map((id) => (
            <li key={id} id={id} className={css.one}>
              <Lamp className={`${css.view} drift`}>
                <Themed name={VIEW[id][0]} alt={VIEW[id][1]} sizes="(min-width: 900px) 34rem, 92vw" />
              </Lamp>
              <div className={css.words}>
                <h2>{t[`${id}.nom`]}</h2>
                <div className={css.sheet}>
                {id === "quinze" && <HiddenCat id="personnages" pose="dort" style={{ right: "6%", bottom: "calc(100% - 1px)", width: "5.5rem" }} />}
                <dl>
                  <div><dt>Objet</dt><dd>{t[`${id}.objet`]}</dd></div>
                  <div><dt>Odeur</dt><dd>{t[`${id}.odeur`]}</dd></div>
                  <div><dt>Geste</dt><dd>{t[`${id}.geste`]}</dd></div>
                </dl>
                </div>
                <p><Inline text={t[`${id}.texte`]} /></p>
                <Veil id={id} closed={t.voile} />
              </div>
            </li>
          ))}
        </ul>
      </VeilProvider>
    </>
  );
}
