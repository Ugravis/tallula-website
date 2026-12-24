import { redirect } from "next/navigation";
import css from "@/features/admin/admin.module.css";
import { ActionForm } from "@/features/admin/ui";
import { currentUser } from "@/server/session";
import { Field } from "@/components/field";
import { enter } from "../../actions";

export const metadata = { title: "Connexion" };

export default async function Page() {
  if (await currentUser()) redirect("/admin");
  return (
    <main className={css.door}>
      <h1>Connexion</h1>
      <ActionForm action={enter} submit="Entrer">
        <Field><label htmlFor="nom">Nom</label><input id="nom" name="nom" autoComplete="username" required autoCapitalize="none" /></Field>
        <Field><label htmlFor="motdepasse">Mot de passe</label><input id="motdepasse" name="motdepasse" type="password" autoComplete="current-password" required /></Field>
      </ActionForm>
    </main>
  );
}
