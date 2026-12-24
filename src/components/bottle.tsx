import css from "./bottle.module.css";

/** One of the twelve bottles, blended into whatever is behind it. */
export const Bottle = ({ id }: { id: string }) => (
  <span className={css.bottle} aria-hidden="true">
    { }
    <img className="of-night" src={`/media/note-${id}-nuit-210.webp`} width={210} height={270} alt="" loading="lazy" decoding="async" />
    { }
    <img className="of-dawn" src={`/media/note-${id}-aube-210.webp`} width={210} height={270} alt="" loading="lazy" decoding="async" />
  </span>
);
