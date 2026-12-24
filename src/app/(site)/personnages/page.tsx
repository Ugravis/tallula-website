import { Lamp } from "@/components/lamp";
import { PageHead } from "@/components/page-head";
import { Inline } from "@/components/rich";
import { Themed } from "@/components/themed";
import { PRESENCES } from "@/content/texts";
import { Veil, VeilProvider } from "@/features/presences/veil";
import css from "@/features/presences/presences.module.css";
import { pageMeta } from "@/lib/seo";
import { getTexts } from "@/server/texts";

export const metadata = pageMeta("Les personnages de la nouvelle", "Elle, lui, la chatte, l’enfant, la voisine du 15 : les personnages de Tallula évoqués par un objet, une odeur et un geste.", "/personnages");

const VIEW: Record<(typeof PRESENCES)[number], [name: string, alt: string]> = {
  elle: ["barrette", "Une barrette argentée en forme de vague, couverte de strass."],
  chatte: ["chat", "Une chatte noire aux yeux bleus, de face."],
  lui: ["livres", "Une étagère de livres d’art, l’un d’eux penché."],
  biscuits: ["cookies", "Une assiette de cookies dont un est entamé."],
  boutique: ["miroir", "Un petit miroir au cadre couvert de feuilles dorées."],
  enfant: ["bol", "Un bol de croquettes et quelques-unes tombées à côté."],
  sonne: ["cles", "Deux grosses clefs anciennes sur un anneau."],
  quinze: ["fenetre", "Une fenêtre à rideaux qui donne sur des toits, une tasse fumante au bord."],
  dix: ["ongles", "Une main aux longs ongles incrustés de pierres."],
};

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
                <dl>
                  <div><dt>Objet</dt><dd>{t[`${id}.objet`]}</dd></div>
                  <div><dt>Odeur</dt><dd>{t[`${id}.odeur`]}</dd></div>
                  <div><dt>Geste</dt><dd>{t[`${id}.geste`]}</dd></div>
                </dl>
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
