import { PageHead } from "@/components/page-head";
import { Notes } from "@/features/notes/notes";
import { pageMeta } from "@/lib/seo";
import { bookComments } from "@/server/comments";
import { getSettings } from "@/server/settings";
import { getTexts } from "@/server/texts";

export const metadata = pageMeta("Les mots pliés, avis des lecteurs", "Les lecteurs de Tallula laissent quelques lignes pliées dans un médaillon. Dépliez leurs mots et glissez le vôtre.", "/mots-plies");

export default function Page() {
  const t = getTexts("mots");
  return (
    <>
      <PageHead title="Les mots pliés" intro={t.intro} path="/mots-plies" />
      <Notes initial={bookComments()} open={getSettings().commentsOpen} empty={t.vide} />
    </>
  );
}
