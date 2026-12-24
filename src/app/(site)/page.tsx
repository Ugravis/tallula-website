import Link from "next/link";
import { Bottle } from "@/components/bottle";
import { Folded } from "@/components/folded";
import { Lamp } from "@/components/lamp";
import { RealMoon } from "@/components/real-moon";
import { Inline } from "@/components/rich";
import { JsonLd } from "@/components/json-ld";
import { Themed } from "@/components/themed";
import { OBJETS } from "@/content/texts";
import { Cat } from "@/features/home/cat";
import { Resume } from "@/features/home/resume";
import css from "@/features/home/home.module.css";
import { day } from "@/lib/format";
import { moonAt } from "@/lib/moon";
import { bookLd } from "@/lib/seo";
import { readingMinutes } from "@/lib/story";
import { bookComments } from "@/server/comments";
import { currentStory } from "@/server/story-repo";
import { getTexts } from "@/server/texts";

export const metadata = { alternates: { canonical: "/" } };

export default function Home() {
  const t = getTexts("accueil");
  const objets = getTexts("cabinet");
  const { words, updatedAt } = currentStory();
  const minutes = readingMinutes(words);
  const moon = moonAt(new Date());
  const notes = bookComments(60).filter((c) => !c.parentId).slice(0, 3);
  return (
    <>
      <JsonLd data={bookLd(words, updatedAt)} />
      <section className={css.hero}>
        <Cat />
        <div className={`wrap ${css.words}`}>
          <h1>Tallula</h1>
          <p><Inline text={t.accroche} /></p>
          <div className={css.go}>
            <Resume label={t.bouton} />
            <span>{minutes} minutes de lecture</span>
          </div>
        </div>
      </section>

      <section className={`wrap ${css.pact}`} aria-label="L’histoire">
        <p className="rise"><Inline text={t.pacte} /></p>
        {t.citation && <blockquote className="rise">«&nbsp;<Inline text={t.citation} />&nbsp;»</blockquote>}
      </section>

      <section className={css.gate}>
        <Themed name="grille" alt="Une grille en fer envahie par une glycine en fleur, le long d’une rue mouillée. Une seule fenêtre est allumée." sizes="100vw" />
        <div className={`wrap`}><div className={css.block}>
          <h2>{t.quartierTitre}</h2>
          <p><Inline text={t.quartierTexte} /></p>
          <Link className="btn" href="/quartier">Entrer dans le quartier</Link>
        </div></div>
      </section>

      <section className={css.shelf}>
        <div className={`wrap ${css.block}`} style={{ maxWidth: "var(--page)" }}>
          <h2>{t.cabinetTitre}</h2>
          <p style={{ maxWidth: "34rem" }}><Inline text={t.cabinetTexte} /></p>
        </div>
        <ul>
          {OBJETS.map((id) => (
            <li key={id}><Link href={`/cabinet#${id}`}><Lamp><Themed name={id} alt="" sizes="(max-width: 640px) 76vw, 30rem" /></Lamp><span>{objets[`${id}.nom`]}</span></Link></li>
          ))}
        </ul>
      </section>

      <section className={`wrap ${css.organ}`}>
        <div className={css.block}>
          <h2>{t.orgueTitre}</h2>
          <p><Inline text={t.orgueTexte} /></p>
          <Link className="btn" href="/orgue-a-parfums">S’asseoir à l’orgue</Link>
        </div>
        <div className={css.bottles}>{["pluie", "amande", "glycine", "rose", "vanille", "santal"].map((id) => <Bottle key={id} id={id} />)}</div>
      </section>

      <section className={`wrap ${css.moon}`}>
        <figure className="rise"><RealMoon phase={moon.phase} label={`Lune de ce soir : ${moon.name}, éclairée à ${Math.round(moon.lit * 100)} %.`} /></figure>
        <div className={css.block}>
          <h2>{t.luneTitre}</h2>
          <p><Inline text={t.luneTexte} /></p>
          <dl>
            <div><dt>Ce soir</dt><dd>{moon.name}</dd></div>
            <div><dt>Prochaine nuit sans lune</dt><dd>{moon.dark ? "maintenant" : day(moon.nextDark)}</dd></div>
          </dl>
        </div>
      </section>

      <section className={`wrap ${css.notes}`}>
        <div className={css.block}>
          <h2>{t.motsTitre}</h2>
          <p><Inline text={t.motsTexte} /></p>
          <Link className="btn" href="/livre-d-or">Lire et écrire</Link>
        </div>
        {notes.length > 0 && <ul>{notes.map((n) => <li key={n.id}><Folded name={n.name} body={n.body} date={day(n.at)} staff={n.staff} /></li>)}</ul>}
      </section>
    </>
  );
}
