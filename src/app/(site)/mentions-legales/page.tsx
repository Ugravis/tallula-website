import { PageHead } from "@/components/page-head";
import { Rich } from "@/components/rich";
import { pageMeta } from "@/lib/seo";
import { getSettings } from "@/server/settings";
import { getTexts } from "@/server/texts";

export const metadata = pageMeta("Mentions légales", "Édition, hébergement et droits d’auteur du site de la nouvelle Tallula.", "/mentions-legales");

export default function Page() {
  const t = getTexts("mentions");
  const { host, contact, creditName, creditUrl } = getSettings();
  return (
    <>
      <PageHead title="Mentions légales" path="/mentions-legales" />
      <div className="wrap"><div className="prose">
        <Rich text={t.edition} />
        {host && <><h2>Hébergement</h2><p style={{ whiteSpace: "pre-line" }}>{host}</p></>}
        {contact && <><h2>Contact</h2><p>{contact}</p></>}
        <h2>Droits d’auteur</h2>
        <Rich text={t.droits} />
        <h2>Images et sons</h2>
        <Rich text={t.images} />
        <h2>Commentaires</h2>
        <p>Les messages des lecteurs paraissent sans relecture préalable, sous la responsabilité de leurs auteurs. Chacun porte un bouton « Signaler ». Les messages injurieux, haineux, publicitaires ou contraires à la loi sont retirés.</p>
        {creditName && <><h2>Réalisation</h2><p>{creditUrl ? <a href={creditUrl} rel="noopener">{creditName}</a> : creditName}</p></>}
      </div></div>
    </>
  );
}
