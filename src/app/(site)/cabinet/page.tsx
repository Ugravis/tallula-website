import Link from "next/link";
import { HiddenCat } from "@/features/cats/hidden-cat";
import { Lamp } from "@/components/lamp";
import { PageHead } from "@/components/page-head";
import { Inline } from "@/components/rich";
import { Themed } from "@/components/themed";
import { OBJETS } from "@/content/texts";
import css from "@/features/cabinet/cabinet.module.css";
import { pageMeta } from "@/lib/seo";
import { plainText } from "@/lib/story";
import { currentStory } from "@/server/story-repo";
import { getTexts } from "@/server/texts";

export const metadata = pageMeta("Le cabinet, objets du récit", "Une barrette en forme de vague, un médaillon de laiton, un miroir doré : les objets de Tallula à éclairer du bout du doigt.", "/cabinet");

const ALT: Record<(typeof OBJETS)[number], string> = {
  barrette: "Une barrette argentée en forme de vague, sertie de strass, devant un vitrail bleu.",
  medaillon: "Un pendentif en laiton en forme de cœur, surmonté de flammes, entrouvert.",
  miroir: "Un petit miroir rectangulaire au cadre fait de feuilles dorées superposées.",
  cookies: "Une assiette en faïence à liseré bleu, avec six cookies dont un croqué.",
  parfum: "Un flacon de parfum en verre à côtes, à moitié plein, avec une étiquette vierge.",
  bible: "Un vieux livre ouvert à tranche dorée, avec une feuille pliée posée sur la page.",
};

export default function Page() {
  const t = getTexts("cabinet");
  const blocks = currentStory().story.flatMap((s) => s.blocks);
  return (
    <>
      <PageHead title="Le cabinet" intro={t.intro} path="/cabinet" />
      <div>
        {OBJETS.map((id) => {
          const quote = plainText(t[`${id}.citation`]);
          const at = quote && blocks.find((b) => plainText(b.text).includes(quote));
          return (
            <section key={id} id={id} className={css.case}>
              <Lamp className={`${css.view} drift`}><Themed name={id} alt={ALT[id]} sizes="(min-width: 900px) 38rem, 92vw" />{id === "miroir" && <HiddenCat id="cabinet" pose="guet" glass style={{ left: "43.5%", top: "55%", width: "13%", height: "auto" }} />}</Lamp>
              <div className={css.card}>
                <h2>{t[`${id}.nom`]}</h2>
                <p className={css.label}>{t[`${id}.cartel`]}</p>
                <p><Inline text={t[`${id}.texte`]} /></p>
                {quote && <blockquote>«&nbsp;<Inline text={quote} />&nbsp;»</blockquote>}
                {at && <Link className="btn small" href={`/recit#p-${at.id}`}>Lire ce passage<span className="sr"> : {t[`${id}.nom`]}</span></Link>}
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}
