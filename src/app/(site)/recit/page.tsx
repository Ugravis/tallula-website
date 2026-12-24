import Link from "next/link";
import { JsonLd } from "@/components/json-ld";
import { Gaze } from "@/components/gaze";
import { Rich } from "@/components/rich";
import { Themed } from "@/components/themed";
import { Resume } from "@/features/reader/resume";
import { Notes } from "@/features/notes/notes";
import { Ending } from "@/features/reader/ending";
import { Reader } from "@/features/reader/reader";
import css from "@/features/reader/reader.module.css";
import { bookLd, pageMeta } from "@/lib/seo";
import { readingMinutes } from "@/lib/story";
import { bookComments } from "@/server/comments";
import { getSettings } from "@/server/settings";
import { currentStory } from "@/server/story-repo";
import { getTexts } from "@/server/texts";

const TITLE = "Lire Tallula, nouvelle fantastique en texte intégral";
export const metadata = pageMeta(TITLE, "Lisez Tallula en ligne et en entier : une nouvelle fantastique où une femme devient chatte pour approcher l’homme qu’elle aime. Une quarantaine de minutes, gratuitement.", "/recit", { title: { absolute: TITLE } });

export default function Page() {
  const { story, words, updatedAt } = currentStory();
  const t = getTexts("recit");
  const book = getTexts("mots");
  const { commentsOpen } = getSettings();
  const minutes = readingMinutes(words);
  return (
    <>
      <JsonLd data={bookLd(words, updatedAt)} />
      <Reader
        story={story}
        minutes={minutes}
        commentsOpen={commentsOpen}
        intro={
          <header className={css.cover}>
            <figure aria-hidden="true"><Themed name="chat-couverture" alt="" sizes="(max-width: 700px) 74vw, 24rem" eager /><Gaze view={[1000, 1000]} at={[500, 507.2]} apart={63.45} scale={1.0444} flip /></figure>
            <h1>Tallula</h1>
            <Rich text={t.intro} />
            <Resume />
          </header>
        }
        end={
          <section className={css.end}>
            <Ending />
            <h2>{t.finTitre}</h2>
            <Rich text={t.fin} />
            <div>
              <Link className="btn full" href="/les-toits">Monter sur les toits</Link>
              <Link className="btn" href="/personnages">Revoir les personnages</Link>
            </div>
          </section>
        }
        after={
          <section id="livre-d-or" className={css.book} aria-labelledby="livre-titre">
            <header className="wrap"><h2 id="livre-titre">Le livre d’or</h2><div className="lede"><Rich text={book.intro} /></div></header>
            <Notes initial={bookComments()} open={commentsOpen} empty={book.vide} />
          </section>
        }
      />
    </>
  );
}
