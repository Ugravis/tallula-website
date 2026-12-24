"use client";
import { day } from "@/lib/format";
import type { Comment } from "./api";
import { Heart } from "./heart";
import { Report } from "./report";
import css from "./comments.module.css";

export const CommentItem = ({ comment: c, children }: { comment: Comment; children?: React.ReactNode }) => (
  <article className={css.item} data-reply={c.parentId !== null || undefined}>
    <header><b>{c.name}</b>{c.staff && <span className={css.badge}>Équipe du site</span>}<time dateTime={new Date(c.at).toISOString()}>{day(c.at)}</time></header>
    <p>{c.body}</p>
    <footer><Heart id={c.id} name={c.name} hearts={c.hearts} />{children}{!c.staff && <Report id={c.id} name={c.name} />}</footer>
  </article>
);
