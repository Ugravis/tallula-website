import { PageHead } from "@/components/page-head";
import { JUDGES } from "@/lib/perfume";
import { Organ, type Opinions } from "@/features/organ/organ";
import { pageMeta } from "@/lib/seo";
import { latestPerfumes } from "@/server/perfumes";
import { getSettings } from "@/server/settings";
import { getTexts } from "@/server/texts";

export const metadata = pageMeta("L’orgue à parfums", "Douze flacons, douze notes de musique : composez un parfum, écoutez son accord et donnez-lui un nom que personne d’autre ne pourra prendre.", "/orgue-a-parfums");

export default function Page() {
  const t = getTexts("orgue");
  const opinions = Object.fromEntries(JUDGES.map((j) => [j, { nom: t[`avis.${j}.nom`], leger: t[`avis.${j}.leger`], fort: t[`avis.${j}.fort`] }])) as Opinions;
  return (
    <>
      <PageHead title="L’orgue à parfums" intro={t.intro} path="/orgue-a-parfums" />
      <Organ kept={latestPerfumes()} open={getSettings().perfumesOpen} wallTitle={t.mur} opinions={opinions} />
    </>
  );
}
