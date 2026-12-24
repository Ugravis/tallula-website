import css from "@/features/admin/admin.module.css";
import { ActionForm } from "@/features/admin/ui";
import { dayTime } from "@/lib/format";
import { listAccess } from "@/server/auth";
import { requireUser } from "@/server/session";
import { getSettings } from "@/server/settings";
import { Field } from "@/components/field";
import { sign, writeSettings } from "../../actions";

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
            <Field><label htmlFor="reportsToHide">Signalements avant de masquer un message</label><input id="reportsToHide" name="reportsToHide" type="number" min={1} max={50} defaultValue={s.reportsToHide} required /></Field>
            <Field><label htmlFor="blockedWords">Mots bloqués, un par ligne. Un message qui en contient un attend votre regard.</label><textarea id="blockedWords" name="blockedWords" defaultValue={s.blockedWords} maxLength={5000} /></Field>
            <Field><label htmlFor="instagram">Compte Instagram de l’autrice</label><input id="instagram" name="instagram" defaultValue={s.instagram} autoCapitalize="none" /></Field>
            <Field><label htmlFor="creditName">Crédit en bas de page</label><input id="creditName" name="creditName" defaultValue={s.creditName} maxLength={60} /></Field>
            <Field><label htmlFor="creditUrl">Lien du crédit</label><input id="creditUrl" name="creditUrl" type="url" defaultValue={s.creditUrl} /></Field>
            <Field><label htmlFor="host">Hébergeur : nom, adresse, téléphone (mentions légales)</label><textarea id="host" name="host" defaultValue={s.host} maxLength={400} /></Field>
            <Field><label htmlFor="contact">Contact public, sans nom de personne (mentions légales)</label><input id="contact" name="contact" defaultValue={s.contact} maxLength={200} /></Field>
          </ActionForm>
        </section>
        <div className={css.section} style={{ gap: "3.5rem" }}>
          <section className={css.section}>
            <h2>Votre signature publique</h2>
            <ActionForm action={sign} submit="Enregistrer" small>
              <Field><label htmlFor="signature">Le nom affiché quand vous répondez à un lecteur</label><input id="signature" name="signature" defaultValue={user.signature} maxLength={40} placeholder="L’autrice" /></Field>
            </ActionForm>
          </section>
          <section className={css.section}>
            <h2>Accès</h2>
            <ul className={css.list}>
              {listAccess().map((a) => (
                <li key={a.name}><div className={css.who}><b>{a.name}</b><span>{a.last_seen ? `Vu le ${dayTime(a.last_seen)}` : "Jamais venu"}</span></div></li>
              ))}
            </ul>
            <p className={css.hint}>Les noms et les mots de passe se règlent dans le fichier <code>.env</code> du serveur. Changer un mot de passe déconnecte cette personne partout.</p>
          </section>
        </div>
      </div>
    </>
  );
}
