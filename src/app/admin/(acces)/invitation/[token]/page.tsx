import css from "@/features/admin/admin.module.css";
import { ActionForm } from "@/features/admin/ui";
import { invited, MIN_PASSWORD } from "@/server/auth";
import { accept } from "../../../actions";

export const metadata = { title: "Invitation", referrer: "no-referrer" as const };

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const user = invited(token);
  if (!user) return <main className={css.door}><h1>Lien expiré</h1><p>Ce lien a déjà servi ou date de plus de sept jours. Demandez-en un nouveau à la personne qui vous l’a envoyé.</p></main>;
  return (
    <main className={css.door}>
      <h1>Bienvenue, {user.name}</h1>
      <p>Choisissez votre mot de passe. Personne d’autre ne pourra le voir. Votre nom de connexion est « {user.name} ».</p>
      <ActionForm action={accept.bind(null, token)} submit="Entrer">
        <input type="hidden" name="username" autoComplete="username" value={user.name} readOnly />
        <div className="field"><label htmlFor="motdepasse">Mot de passe, {MIN_PASSWORD} caractères au moins</label><input id="motdepasse" name="motdepasse" type="password" autoComplete="new-password" minLength={MIN_PASSWORD} required /></div>
        <div className="field"><label htmlFor="encore">Une deuxième fois</label><input id="encore" name="encore" type="password" autoComplete="new-password" required /></div>
      </ActionForm>
    </main>
  );
}
