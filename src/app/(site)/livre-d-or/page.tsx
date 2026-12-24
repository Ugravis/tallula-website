import { HiddenCat } from "@/features/cats/hidden-cat";
import { PageHead } from "@/components/page-head";
import { Notes } from "@/features/notes/notes";
import { pageMeta } from "@/lib/seo";
import { bookComments } from "@/server/comments";
import { getSettings } from "@/server/settings";
import { getTexts } from "@/server/texts";

export const metadata = pageMeta("Le livre d’or, avis des lecteurs", "Ce que les lecteurs de Tallula ont envie d’en dire. Lisez leurs mots et laissez le vôtre, avec un simple pseudo.", "/livre-d-or");

export default function Page() {
  const t = getTexts("mots");
  return (
    <>
      <PageHead title="Le livre d’or" intro={t.intro} path="/livre-d-or" />
      <Notes initial={bookComments()} open={getSettings().commentsOpen} empty={t.vide} cat={<HiddenCat id="livre" pose="dort" style={{ right: "0.5rem", top: "0.2rem", width: "5rem" }} />} />
    </>
  );
}
