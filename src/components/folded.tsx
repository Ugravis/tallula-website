import css from "./folded.module.css";

type Props = { name: string; body: string; date: string; staff?: boolean; children?: React.ReactNode };

/** A note on paper, once folded in three: the creases remain. */
export const Folded = ({ name, body, date, staff, children }: Props) => (
  <article className={css.note} style={{ "--tilt": `${((body.length * 7 + name.length * 13) % 5) * 0.4 - 0.8}deg` } as React.CSSProperties}>
    <header><b>{name}</b>{staff && <small>Équipe du site</small>}<span>{date}</span></header>
    <p>{body}</p>
    {children}
  </article>
);
