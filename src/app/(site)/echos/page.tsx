import { PageHead } from "@/components/page-head";
import { Inline } from "@/components/rich";
import { ECHOS } from "@/content/texts";
import css from "@/features/echoes/echoes.module.css";
import { Memory } from "@/features/echoes/memory";
import { pageMeta } from "@/lib/seo";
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
            <div className={css.frame}><Memory id={id} /></div>
            <div><h2>{t[`${id}.nom`]}</h2><p>{t[`${id}.auteur`]}</p><p><Inline text={t[`${id}.texte`]} /></p></div>
          </li>
        ))}
      </ul>
    </>
  );
}
