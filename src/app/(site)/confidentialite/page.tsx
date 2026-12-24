import Link from "next/link";
import { PageHead } from "@/components/page-head";
import { pageMeta } from "@/lib/seo";
import { getSettings } from "@/server/settings";

export const metadata = pageMeta("Confidentialité", "Aucun cookie, aucun traceur, aucun service tiers : ce que le site de Tallula garde, et pour combien de temps.", "/confidentialite");

export default function Page() {
  const { contact } = getSettings();
  return (
    <>
      <PageHead title="Confidentialité" path="/confidentialite" intro="Pas de cookie, pas de publicité, aucun service extérieur. Voici tout ce que ce site garde." />
      <div className="wrap"><div className="prose">
        <h2>Sur votre appareil</h2>
        <p>Votre page de lecture, vos réglages de confort, le parfum choisi pour la musique, ce que vous avez trouvé de caché, les cœurs donnés et votre pseudo restent dans la mémoire de votre navigateur. Ils ne nous sont jamais envoyés, sauf le pseudo quand vous publiez un message, et un cœur quand vous le donnez. Effacer les données du site dans votre navigateur les supprime.</p>
        <h2>La fréquentation</h2>
        <p>Nous comptons les pages vues, le type d’appareil, le site d’où vous venez et jusqu’où le récit est lu, pour savoir s’il trouve ses lecteurs. Votre adresse IP est transformée en une empreinte qui change chaque jour et n’est jamais enregistrée : personne ne peut être suivi d’un jour à l’autre. Ces chiffres sont gardés vingt-cinq mois. Si votre navigateur envoie le signal « Do Not Track » ou « Global Privacy Control », rien n’est compté.</p>
        <h2>Les messages et les parfums</h2>
        <p>Un message publié contient votre pseudo, votre texte et sa date. Pour lutter contre les abus, une empreinte chiffrée de votre adresse IP lui est associée pendant un an, puis effacée. Elle ne permet pas de retrouver l’adresse. Un signalement garde sa raison pendant un an, lue seulement par l’équipe du site. Un cœur est compté sans votre nom, avec la même empreinte, effacée elle aussi au bout d’un an. Les messages restent en ligne tant que le site existe, ou jusqu’à leur retrait.</p>
        <h2>Vos droits</h2>
        <p>Vous pouvez demander la copie ou la suppression d’un message que vous avez écrit. {contact ? <>Écrivez à {contact}.</> : <>Utilisez le bouton « Signaler » sous le message, ou laissez un mot sur la page <Link href="/livre-d-or">Le livre d’or</Link>.</>} En cas de difficulté, vous pouvez saisir la CNIL.</p>
      </div></div>
    </>
  );
}
