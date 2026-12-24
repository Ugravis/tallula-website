import { PageHead } from "@/components/page-head";
import { Rich } from "@/components/rich";
import { pageMeta } from "@/lib/seo";
import { getSettings } from "@/server/settings";
import { getTexts } from "@/server/texts";

export const metadata = pageMeta("Accessibilité", "Réglages de lecture, navigation au clavier et engagement d’accessibilité du site de la nouvelle Tallula.", "/accessibilite");

export default function Page() {
  const t = getTexts("accessibilite");
  const { contact } = getSettings();
  return (
    <>
      <PageHead title="Accessibilité" path="/accessibilite" />
      <div className="wrap"><div className="prose">
        <Rich text={t.texte} />
        <h2>Régler sa lecture</h2>
        <p>Le bouton « Confort de lecture », en haut de chaque page, change la taille du texte, l’espace entre les lignes, la police, les contrastes et le thème. Le mode calme arrête la pluie, les lueurs et toutes les animations. Il s’active tout seul si votre appareil demande moins de mouvements.</p>
        <h2>Au clavier</h2>
        <p>La touche Tab parcourt les liens et les boutons, Échap ferme les panneaux. Sur la page du récit, activez « Traces des lecteurs » pour commenter un paragraphe sans souris : un bouton apparaît alors à côté de chacun.</p>
        <h2>Sons</h2>
        <p>L’ambiance sonore commence à votre premier geste sur le site. Le haut-parleur, en haut de page et dans la barre de lecture, la coupe ou règle son volume, et votre choix est gardé. Elle n’apporte aucune information nécessaire à la lecture.</p>
        <h2>Limites connues</h2>
        <p>La carte du quartier et l’orgue à parfums reposent en partie sur la couleur et le son. Leurs textes disent la même chose autrement.</p>
        {contact && <><h2>Signaler un problème</h2><p>Écrivez-nous : {contact}</p></>}
      </div></div>
    </>
  );
}
