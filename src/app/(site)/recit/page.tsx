import Link from "next/link";
import { JsonLd } from "@/components/json-ld";
import { MoonShape } from "@/components/moon";
import { Rich } from "@/components/rich";
import { Resume } from "@/features/reader/resume";
import { Reader } from "@/features/reader/reader";
import css from "@/features/reader/reader.module.css";
import { bookLd, pageMeta } from "@/lib/seo";
import { readingMinutes } from "@/lib/story";
import { getSettings } from "@/server/settings";
import { currentStory } from "@/server/story-repo";
import { getTexts } from "@/server/texts";

export const metadata = pageMeta("Le récit, texte intégral", "Lisez Tallula en ligne et en entier : une nouvelle fantastique où une femme devient chatte pour approcher l’homme qu’elle aime. Une quarantaine de minutes, gratuitement.", "/recit");

export default function Page() {
  const { story, words, updatedAt } = currentStory();
  const t = getTexts("recit");
  const minutes = readingMinutes(words);
  return (
    <>
      <JsonLd data={bookLd(words, updatedAt)} />
      <Reader
        story={story}
        minutes={minutes}
        commentsOpen={getSettings().commentsOpen}
        intro={
          <header className={css.cover}>
            <figure aria-hidden="true"><img src="/media/chat-1280.webp" srcSet="/media/chat-800.webp 800w, /media/chat-1280.webp 1280w, /media/chat-1600.webp 1600w" sizes="(max-width: 700px) 36rem, 62rem" width={1600} height={900} alt="" /></figure>
            <h1>Tallula</h1>
            <Rich text={t.intro} />
            <Resume />
          </header>
        }
        end={
          <section className={css.end}>
            <MoonShape phase={0.5} size={72} />
            <h2>{t.finTitre}</h2>
            <Rich text={t.fin} />
            <div>
              <Link className="btn full" href="/les-toits">Monter sur les toits</Link>
              <Link className="btn" href="/livre-d-or">Laisser un mot</Link>
              <Link className="btn" href="/personnages">Revoir les personnages</Link>
            </div>
          </section>
        }
      />
    </>
  );
}
