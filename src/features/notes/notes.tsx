"use client";
import { useEffect, useState } from "react";
import { Folded } from "@/components/folded";
import type { Comment } from "@/features/comments/api";
import { CommentForm } from "@/features/comments/form";
import { Heart } from "@/features/comments/heart";
import { CommentItem } from "@/features/comments/item";
import { Report } from "@/features/comments/report";
import { day } from "@/lib/format";
import css from "./notes.module.css";

const FIRST = 9;

/** The guest book, on its own page and under the last line of the story. */
export function Notes({ initial, open, empty, cat }: { initial: Comment[]; open: boolean; empty: string; cat?: React.ReactNode }) {
  const [all, setAll] = useState(initial);
  const [replyTo, setReplyTo] = useState<number | null>(null);
  const [more, setMore] = useState(false);
  // Coming from a star above the roofs, the word may be further down than the first ones
  useEffect(() => {
    const target = /^#mot-(\d+)$/.exec(location.hash)?.[1];
    if (!target || document.getElementById(`mot-${target}`) || !initial.some((c) => c.id === +target)) return;
    const wait = setTimeout(() => {
      setMore(true);
      requestAnimationFrame(() => document.getElementById(`mot-${target}`)?.scrollIntoView({ block: "center" }));
    });
    return () => clearTimeout(wait);
  }, [initial]);
  const roots = all.filter((c) => !c.parentId);
  const add = (c: Comment) => setAll((list) => [c, ...list]);
  return (
    <div className={`wrap ${css.page}`}>
      {open ? <div className={css.write}>{cat}<h2>Signer le livre d’or</h2><CommentForm label="Votre mot" submit="Signer" onSent={add} /></div> : <p className="note">Le livre d’or est fermé pour le moment.</p>}
      {roots.length ? (
        <div className={css.read}>
        <ul className={css.list} aria-label="Mots des lecteurs">
          {(more ? roots : roots.slice(0, FIRST)).map((c) => {
            const replies = all.filter((r) => r.parentId === c.id).sort((a, b) => a.at - b.at);
            return (
              <li key={c.id} id={`mot-${c.id}`}>
                <Folded name={c.name} body={c.body} date={day(c.at)} staff={c.staff}>
                  <div className={css.below}>
                    {replies.map((r) => <CommentItem key={r.id} comment={r} />)}
                    <div className={css.acts}>
                      <Heart id={c.id} name={c.name} hearts={c.hearts} />
                      {open && <button type="button" aria-expanded={replyTo === c.id} onClick={() => setReplyTo(replyTo === c.id ? null : c.id)}>Répondre</button>}
                      {!c.staff && <Report id={c.id} name={c.name} />}
                    </div>
                    {replyTo === c.id && <CommentForm parentId={c.id} label={`Répondre à ${c.name}`} submit="Répondre" autoFocus onSent={(r) => { add(r); setReplyTo(null); }} />}
                  </div>
                </Folded>
              </li>
            );
          })}
        </ul>
        {roots.length > FIRST && !more && <button type="button" className="btn" onClick={() => setMore(true)}>Lire les {roots.length} mots</button>}
        </div>
      ) : <p className="lede">{empty}</p>}
    </div>
  );
}
