import { PageHead } from "@/components/page-head";
import { LIEUX } from "@/content/texts";
import { ScentMap } from "@/features/map/map";
import { pageMeta } from "@/lib/seo";
import { getTexts } from "@/server/texts";

export const metadata = pageMeta("Le quartier, carte des odeurs", "Huit cents mètres autour d’une grille : la carte du quartier de Tallula telle qu’une chatte la garde en mémoire, par les odeurs.", "/quartier");

/** The shop is there one day out of three. */
const shopOpen = (now: Date) => Math.floor(now.getTime() / 864e5) % 3 === 0;

export default function Page() {
  const t = getTexts("quartier");
  const shop = shopOpen(new Date());
  const places = LIEUX.filter((id) => id !== "boutique" || shop).map((id) => ({ id, name: t[`${id}.nom`], smell: t[`${id}.odeur`], text: t[`${id}.texte`] }));
  return (
    <>
      <PageHead title="Le quartier" intro={t.intro} path="/quartier" />
      <ScentMap places={places} />
    </>
  );
}
