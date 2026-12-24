import Link from "next/link";
import { notFound } from "next/navigation";
import { TEXTS, type PageKey } from "@/content/texts";
import css from "@/features/admin/admin.module.css";
import { TextsEditor } from "@/features/admin/texts-editor";
import { requireUser } from "@/server/session";
import { isPage, textFields } from "@/server/texts";

export const metadata = { title: "Textes" };

export default async function Page({ params }: { params: Promise<{ page: string }> }) {
  await requireUser();
  const { page } = await params;
  if (!isPage(page)) notFound();
  const fields = textFields(page);
  return (
    <>
      <div className={css.top}><h1>Textes</h1><Link href={TEXTS[page].path}>Voir la page</Link></div>
      <nav className={css.tabs} aria-label="Pages">{(Object.keys(TEXTS) as PageKey[]).map((k) => <Link key={k} href={`/admin/textes/${k}`} aria-current={k === page ? "page" : undefined}>{TEXTS[k].label}</Link>)}</nav>
      <p className={css.hint}><code>*mot*</code> met en italique, une ligne vide commence un paragraphe. Un champ vide masque son emplacement sur la page.</p>
      <TextsEditor key={page} page={page} fields={fields} />
    </>
  );
}
