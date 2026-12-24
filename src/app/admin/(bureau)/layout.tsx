import css from "@/features/admin/admin.module.css";
import { AdminNav } from "@/features/admin/nav";
import { attentionCount } from "@/server/comments";
import { requireUser } from "@/server/session";

export default async function DeskLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <>
      <a href="#contenu" className="skip">Aller au contenu</a>
      <AdminNav attention={attentionCount()} name={user.name} />
      <main id="contenu" tabIndex={-1} className={css.main}>{children}</main>
    </>
  );
}
