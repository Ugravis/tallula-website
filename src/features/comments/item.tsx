"use client";
import { useState } from "react";
import { day } from "@/lib/format";
import { post, type Comment } from "./api";
import { Heart } from "./heart";
import css from "./comments.module.css";

export function Report({ id }: { id: number }) {
  const [sent, setSent] = useState(false);
  return (
    <button type="button" className={css.link} disabled={sent} onClick={() => post(`/api/comments/${id}/report`).then(() => setSent(true), () => {})}>
      <span role="status">{sent ? "Signalé, merci" : "Signaler"}</span>
    </button>
  );
}

export const CommentItem = ({ comment: c, children }: { comment: Comment; children?: React.ReactNode }) => (
  <article className={css.item} data-reply={c.parentId !== null || undefined}>
    <header><b>{c.name}</b>{c.staff && <span className={css.badge}>Équipe du site</span>}<time dateTime={new Date(c.at).toISOString()}>{day(c.at)}</time></header>
    <p>{c.body}</p>
    <footer><Heart id={c.id} name={c.name} hearts={c.hearts} />{children}{!c.staff && <Report id={c.id} />}</footer>
  </article>
);
