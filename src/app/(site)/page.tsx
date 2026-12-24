import Link from "next/link";
import { Bottle } from "@/components/bottle";
import { Heart } from "@/features/comments/heart";
import { Folded } from "@/components/folded";
import { Layers } from "@/components/layers";
import { Lamp } from "@/components/lamp";
import { PaperMoon } from "@/components/paper-moon";
import { HiddenCat } from "@/features/cats/hidden-cat";
import { CatHour } from "@/features/home/cat-hour";
import { Inline, Rich } from "@/components/rich";
import { JsonLd } from "@/components/json-ld";
import { Themed } from "@/components/themed";
import { OBJETS } from "@/content/texts";
import { Hero } from "@/features/home/hero";
import { Resume } from "@/features/home/resume";
import css from "@/features/home/home.module.css";
import { day } from "@/lib/format";
import { moonAt } from "@/lib/moon";
import { bookLd, pageMeta } from "@/lib/seo";
import { readingMinutes } from "@/lib/story";
import { bookComments } from "@/server/comments";
import { currentStory } from "@/server/story-repo";
import { getTexts } from "@/server/texts";

const TITLE = "Tallula, une nouvelle à lire en ligne";
export const metadata = pageMeta(TITLE, "Une femme accepte de devenir chatte pour approcher l’homme qu’elle aime. Lisez Tallula, une nouvelle fantastique et sensuelle, en texte intégral.", "/", { title: { absolute: TITLE } });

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
        <Hero />
        <div className={`wrap ${css.words}`}>
          <h1>Tallula</h1>
          <p><Inline text={t.accroche} /></p>
          <div className={css.go}>
            <Resume label={t.bouton} />
            <span>{minutes} minutes de lecture</span>
          </div>
        </div>
      </section>

      {t.heureTexte && <CatHour title={t.heureTitre}><Rich text={t.heureTexte} /></CatHour>}

      <section className={`wrap ${css.pact}`} aria-label="L’histoire">
        <p className="rise"><Inline text={t.pacte} /></p>
        {t.citation && <blockquote className="rise">«&nbsp;<Inline text={t.citation} />&nbsp;»</blockquote>}
      </section>

      <section className={css.gate}>
        <Layers className={css.street} ratio={[8, 5]} widths={[800, 1280, 1600, 2800]} sizes="(max-aspect-ratio: 1/1) 175vw, 100vw" sheets={[
          { name: "rue", near: 8, far: 90, alt: "Une rue la nuit, et une seule fenêtre allumée." },
          { name: "grille", near: 34, far: -20, alt: "Une grille en fer, prise dans une glycine en fleur." },
        ]} />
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
            <li key={id}><Link href={`/cabinet#${id}`}><Lamp><Themed name={id} alt="" sizes="(max-width: 640px) 70vw, 24rem" /></Lamp><span>{objets[`${id}.nom`]}</span></Link></li>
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
        <figure className="rise"><PaperMoon phase={moon.phase} label={`Lune de ce soir : ${moon.name}, éclairée à ${Math.round(moon.lit * 100)} %.`} /><HiddenCat id="accueil" pose="assis" glass style={{ left: "40%", bottom: "-3%", width: "19%" }} /></figure>
        <div className={css.block}>
          <h2>{t.luneTitre}</h2>
          <p><Inline text={t.luneTexte} /></p>
          <dl>
            <div><dt>Ce soir</dt><dd>{moon.name}</dd></div>
            <div><dt>Prochaine nuit sans lune</dt><dd>{moon.dark ? "maintenant" : day(new Date(moon.nextDark.getTime() - 1.5 * 864e5))}</dd></div>
          </dl>
        </div>
      </section>

      <section className={`wrap ${css.notes}`}>
        <div className={css.block}>
          <h2>{t.motsTitre}</h2>
          <p><Inline text={t.motsTexte} /></p>
          <Link className="btn" href="/livre-d-or">Lire et écrire</Link>
        </div>
        {notes.length > 0 && <ul>{notes.map((n) => <li key={n.id}><Folded name={n.name} body={n.body} date={day(n.at)} staff={n.staff}><div className={css.heart}><Heart id={n.id} name={n.name} hearts={n.hearts} /></div></Folded></li>)}</ul>}
      </section>
    </>
  );
}
