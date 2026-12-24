"use client";
import { useState } from "react";
import { Folded } from "@/components/folded";
import type { Comment } from "@/features/comments/api";
import { CommentForm } from "@/features/comments/form";
import { CommentItem, Report } from "@/features/comments/item";
import { day } from "@/lib/format";
import css from "./notes.module.css";

export function Notes({ initial, open, empty }: { initial: Comment[]; open: boolean; empty: string }) {
  const [all, setAll] = useState(initial);
  const [replyTo, setReplyTo] = useState<number | null>(null);
  const roots = all.filter((c) => !c.parentId);
  const add = (c: Comment) => setAll((list) => [c, ...list]);
  return (
    <div className={`wrap ${css.page}`}>
      {open ? <div className={css.write}><h2>Signer le livre d’or</h2><CommentForm label="Votre mot" submit="Signer" onSent={add} /></div> : <p className="note">Le livre d’or est fermé pour le moment.</p>}
      {roots.length ? (
        <ul className={css.list} aria-label="Mots des lecteurs">
          {roots.map((c) => {
            const replies = all.filter((r) => r.parentId === c.id).sort((a, b) => a.at - b.at);
            return (
              <li key={c.id}>
                <Folded name={c.name} body={c.body} date={`${day(c.at)}${replies.length ? `, ${replies.length} réponse${replies.length > 1 ? "s" : ""}` : ""}`} staff={c.staff}>
                  <div className={css.below}>
                    {replies.map((r) => <CommentItem key={r.id} comment={r} />)}
                    <div className={css.acts}>
                      {open && <button type="button" aria-expanded={replyTo === c.id} onClick={() => setReplyTo(replyTo === c.id ? null : c.id)}>Répondre</button>}
                      {!c.staff && <Report id={c.id} />}
                    </div>
                    {replyTo === c.id && <CommentForm parentId={c.id} label={`Répondre à ${c.name}`} submit="Répondre" autoFocus onSent={(r) => { add(r); setReplyTo(null); }} />}
                  </div>
                </Folded>
              </li>
            );
          })}
        </ul>
      ) : <p className="lede">{empty}</p>}
    </div>
  );
}
