"use client";
import { useState } from "react";
import type { Comment } from "./api";
import { CommentForm } from "./form";
import { CommentItem } from "./item";
import css from "./comments.module.css";

/** Messages with their replies below them. */
export function CommentList({ comments, onAdd }: { comments: Comment[]; onAdd: (c: Comment) => void }) {
  const [replyTo, setReplyTo] = useState<number | null>(null);
  return (
    <ul className={css.list}>
      {comments.filter((c) => !c.parentId).map((c) => (
        <li key={c.id}>
          <CommentItem comment={c}><button type="button" className={css.link} aria-expanded={replyTo === c.id} onClick={() => setReplyTo(replyTo === c.id ? null : c.id)}>Répondre</button></CommentItem>
          {comments.filter((r) => r.parentId === c.id).sort((a, b) => a.at - b.at).map((r) => <CommentItem key={r.id} comment={r} />)}
          {replyTo === c.id && <div className={css.reply}><CommentForm parentId={c.id} label={`Répondre à ${c.name}`} submit="Répondre" autoFocus onSent={(r) => { onAdd(r); setReplyTo(null); }} /></div>}
        </li>
      ))}
    </ul>
  );
}
