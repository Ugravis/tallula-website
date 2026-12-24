import Link from "next/link";
import css from "@/features/admin/admin.module.css";
import { dayTime, number } from "@/lib/format";
import { requireUser } from "@/server/session";
import { listVersions } from "@/server/story-repo";

export const metadata = { title: "Versions du récit" };

export default async function Page() {
  await requireUser();
  const list = listVersions();
  return (
    <>
      <div className={css.top}><h1>Versions du récit</h1><Link className="btn" href="/admin/recit">Retour au récit</Link></div>
      <ul className={css.list}>
        {list.map((v, i) => (
          <li key={v.id}>
            <div className={css.who}><b>{i === 0 ? "En ligne" : `Version ${v.id}`}</b><span>{dayTime(v.created_at)}, par {v.author}</span><span>{number(v.words)} mots</span></div>
            {v.note && <p>{v.note}</p>}
            <p><Link href={`/admin/recit/versions/${v.id}`}>{i === 0 ? "Voir ce qui a changé" : "Comparer ou rétablir"}</Link></p>
          </li>
        ))}
      </ul>
    </>
  );
}
