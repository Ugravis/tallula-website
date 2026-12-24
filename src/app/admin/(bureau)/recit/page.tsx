import Link from "next/link";
import css from "@/features/admin/admin.module.css";
import { StoryEditor } from "@/features/admin/story-editor";
import { dayTime, number } from "@/lib/format";
import { sceneToSource } from "@/lib/story";
import { requireUser } from "@/server/session";
import { currentStory } from "@/server/story-repo";

export const metadata = { title: "Récit" };

export default async function Page() {
  await requireUser();
  const { version, words, story, updatedAt } = currentStory();
  return (
    <>
      <div className={css.top}>
        <div>
          <h1>Récit</h1>
          <p className={css.hint}>{number(words)} mots, {story.length} scènes{updatedAt ? `, modifié le ${dayTime(updatedAt)}` : ""}</p>
        </div>
        <Link className="btn" href="/admin/recit/versions">Toutes les versions</Link>
      </div>
      <p className={css.hint}>Une ligne vide sépare deux paragraphes. <code>*mot*</code> met en italique. <code>&gt;</code> en début de ligne écrit un vers. Les commentaires des lecteurs suivent leur passage quand vous le retouchez.</p>
      <StoryEditor version={version} scenes={story.map((s) => ({ id: s.id, voice: s.voice, body: sceneToSource(s).replace(/^@\w+\n\n/, "") }))} />
    </>
  );
}
