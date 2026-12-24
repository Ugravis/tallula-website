import { HiddenCat } from "@/features/cats/hidden-cat";
import { PageHead } from "@/components/page-head";
import { Inline } from "@/components/rich";
import { ECHOS } from "@/content/texts";
import css from "@/features/echoes/echoes.module.css";
import { pageMeta } from "@/lib/seo";
import { media } from "@/lib/media";
import { getTexts } from "@/server/texts";

export const metadata = pageMeta("Les échos, œuvres citées", "Nattier, Renoir, Lempicka, Cocteau, Le Parc de Preljocaj : les tableaux, films et danses que la nouvelle Tallula convoque.", "/echos");

export default function Page() {
  const t = getTexts("echos");
  return (
    <>
      <PageHead title="Les échos" intro={t.intro} path="/echos" />
      <ul className={`wrap ${css.wall}`}>
        {ECHOS.map((id) => (
          <li key={id}>
            {id === "cocteau" && <HiddenCat id="echos" pose="assis" style={{ right: "12%", bottom: "calc(100% - 3px)", width: "3.2rem" }} />}
            <div className={css.frame}><img src={media(`echo-${id}-nuit-840.avif`)} srcSet={`${media(`echo-${id}-nuit-420.avif`)} 420w, ${media(`echo-${id}-nuit-840.avif`)} 840w`} sizes="(max-width: 640px) 90vw, 30rem" width={840} height={1008} alt="" loading="lazy" decoding="async" /></div>
            <div><h2>{t[`${id}.nom`]}</h2><p>{t[`${id}.auteur`]}</p><p><Inline text={t[`${id}.texte`]} /></p></div>
          </li>
        ))}
      </ul>
    </>
  );
}
