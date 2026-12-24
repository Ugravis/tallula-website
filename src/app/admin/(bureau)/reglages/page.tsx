import css from "@/features/admin/admin.module.css";
import { ActionButton, ActionForm } from "@/features/admin/ui";
import { dayTime } from "@/lib/format";
import { listAccess, MIN_PASSWORD } from "@/server/auth";
import { requireUser } from "@/server/session";
import { getSettings } from "@/server/settings";
import { dropAccess, newPassword, sendInvite, sign, writeSettings } from "../../actions";

export const metadata = { title: "Réglages" };

export default async function Page() {
  const user = await requireUser();
  const s = getSettings();
  return (
    <>
      <h1>Réglages</h1>
      <div className={css.pair}>
        <section className={css.section}>
          <h2>Le site</h2>
          <ActionForm action={writeSettings} submit="Enregistrer">
            <label className={css.check}><input type="checkbox" name="commentsOpen" defaultChecked={s.commentsOpen} />Les lecteurs peuvent écrire des messages</label>
            <label className={css.check}><input type="checkbox" name="perfumesOpen" defaultChecked={s.perfumesOpen} />Les lecteurs peuvent garder des parfums</label>
            <div className="field"><label htmlFor="reportsToHide">Signalements avant de masquer un message</label><input id="reportsToHide" name="reportsToHide" type="number" min={1} max={50} defaultValue={s.reportsToHide} required /></div>
            <div className="field"><label htmlFor="blockedWords">Mots bloqués, un par ligne. Un message qui en contient un attend votre regard.</label><textarea id="blockedWords" name="blockedWords" defaultValue={s.blockedWords} maxLength={5000} /></div>
            <div className="field"><label htmlFor="instagram">Compte Instagram de l’autrice</label><input id="instagram" name="instagram" defaultValue={s.instagram} autoCapitalize="none" /></div>
            <div className="field"><label htmlFor="creditName">Crédit en bas de page</label><input id="creditName" name="creditName" defaultValue={s.creditName} maxLength={60} /></div>
            <div className="field"><label htmlFor="creditUrl">Lien du crédit</label><input id="creditUrl" name="creditUrl" type="url" defaultValue={s.creditUrl} /></div>
            <div className="field"><label htmlFor="host">Hébergeur : nom, adresse, téléphone (mentions légales)</label><textarea id="host" name="host" defaultValue={s.host} maxLength={400} /></div>
            <div className="field"><label htmlFor="contact">Contact public, sans nom de personne (mentions légales)</label><input id="contact" name="contact" defaultValue={s.contact} maxLength={200} /></div>
          </ActionForm>
        </section>
        <div className={css.section} style={{ gap: "3.5rem" }}>
          <section className={css.section}>
            <h2>Votre signature publique</h2>
            <ActionForm action={sign} submit="Enregistrer" small>
              <div className="field"><label htmlFor="signature">Le nom affiché quand vous répondez à un lecteur</label><input id="signature" name="signature" defaultValue={user.signature} maxLength={40} placeholder="L’autrice" /></div>
            </ActionForm>
          </section>
          <section className={css.section}>
            <h2>Accès</h2>
            <ul className={css.list}>
              {listAccess().map((a) => (
                <li key={a.id}>
                  <div className={css.who}><b>{a.name}</b><span>{a.last_seen ? `Vu le ${dayTime(a.last_seen)}` : a.pending ? "Invitation en attente" : a.active ? "Jamais venu" : "Invitation expirée"}</span></div>
                  {a.id !== user.id && <div className={css.row}><ActionButton run={dropAccess.bind(null, a.id)} danger confirm={`Retirer l’accès de ${a.name} ?`}>Retirer</ActionButton></div>}
                </li>
              ))}
            </ul>
            <ActionForm action={sendInvite} submit="Créer un lien" small>
              <div className="field"><label htmlFor="nom">Inviter quelqu’un, ou refaire le lien d’une personne qui a perdu son mot de passe</label><input id="nom" name="nom" placeholder="Son nom de connexion" minLength={2} maxLength={40} required autoComplete="off" /></div>
            </ActionForm>
          </section>
          <section className={css.section}>
            <h2>Votre mot de passe</h2>
            <ActionForm action={newPassword} submit="Changer" small>
              <div className="field"><label htmlFor="actuel">Mot de passe actuel</label><input id="actuel" name="actuel" type="password" autoComplete="current-password" required /></div>
              <div className="field"><label htmlFor="nouveau">Nouveau, {MIN_PASSWORD} caractères au moins</label><input id="nouveau" name="nouveau" type="password" autoComplete="new-password" minLength={MIN_PASSWORD} required /></div>
            </ActionForm>
          </section>
        </div>
      </div>
    </>
  );
}
