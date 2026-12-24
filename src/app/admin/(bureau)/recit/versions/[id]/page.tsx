import Link from "next/link";
import { notFound } from "next/navigation";
import css from "@/features/admin/admin.module.css";
import { ActionButton } from "@/features/admin/ui";
import { dayTime, number } from "@/lib/format";
import { diffStories, type DiffLine } from "@/lib/story";
import { requireUser } from "@/server/session";
import { currentStory, getVersion, listVersions } from "@/server/story-repo";
import { restoreVersion } from "../../../../actions";

export const metadata = { title: "Comparer une version" };

/** Long unchanged stretches are folded, one paragraph kept on each side for context. */
function fold(lines: DiffLine[]): (DiffLine | number)[] {
  const near = (i: number) => [i - 1, i, i + 1].some((k) => lines[k] && lines[k].type !== "same");
  const out: (DiffLine | number)[] = [];
  lines.forEach((l, i) => {
    if (near(i)) out.push(l);
    else if (typeof out.at(-1) === "number") (out[out.length - 1] as number)++;
    else out.push(1);
  });
  return out;
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requireUser();
  const id = Number((await params).id);
  const v = Number.isInteger(id) ? getVersion(id) : null;
  if (!v) notFound();
  const now = currentStory();
  const live = v.id === now.version;
  const before = live ? getVersion(listVersions()[1]?.id ?? 0) : null;
  const lines = live ? diffStories(before?.story ?? [], v.story) : diffStories(v.story, now.story);
  const changed = lines.some((l) => l.type !== "same");
  return (
    <>
      <div className={css.top}>
        <div><h1>{live ? "Version en ligne" : `Version ${v.id}`}</h1><p className={css.hint}>{dayTime(v.created_at)}, par {v.author}, {number(v.words)} mots{v.note && `. ${v.note}`}</p></div>
        <div className={css.row}>
          <Link className="btn small" href="/admin/recit/versions">Toutes les versions</Link>
          {!live && <ActionButton run={restoreVersion.bind(null, v.id)} confirm="Remettre cette version en ligne ? L’actuelle restera dans la liste.">Rétablir</ActionButton>}
        </div>
      </div>
      <p>{!changed ? "Les deux textes sont identiques." : live ? "Ce que cette version a changé par rapport à la précédente." : "Ce qui a changé depuis cette version. En rouge, son texte ; en vert, celui en ligne."}</p>
      {changed && (
        <div className={css.diff}>
          {fold(lines).map((l, i) =>
            typeof l === "number" ? <p key={i} className={css.skip}>{l} paragraphe{l > 1 ? "s" : ""} sans changement</p>
            : <p key={i} className={l.type === "same" ? undefined : css[l.type]}>{l.type === "added" ? <ins>{l.text}</ins> : l.type === "removed" ? <del>{l.text}</del> : l.text}</p>)}
        </div>
      )}
    </>
  );
}
