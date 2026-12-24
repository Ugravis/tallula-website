"use client";
import { useId, useState } from "react";
import css from "./folded.module.css";

type Props = { name: string; body: string; date: string; staff?: boolean; children?: React.ReactNode };

/** A note folded in three. The text stays in the page for search and screen readers through the button. */
export function Folded({ name, body, date, staff, children }: Props) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <article className={css.note} data-open={open} style={{ "--tilt": `${((body.length * 7 + name.length * 13) % 5) - 2}deg` } as React.CSSProperties}>
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
        <span className={css.name}>{name}{staff && <small>Équipe du site</small>}</span>
        <span className={css.date}>{date}</span>
        <span className="sr">{open ? "Replier" : "Déplier"} le mot</span>
      </button>
      <div id={id} className={css.sheet} inert={!open}><div>
        <p>{body}</p>
        {children}
      </div></div>
    </article>
  );
}
