import css from "./bottle.module.css";
import { NOTES } from "@/lib/perfume";

const SHAPES = [
  { body: "M22 58H78Q86 58 86 68V112Q86 120 78 120H22Q14 120 14 112V68Q14 58 22 58Z", ribs: [[18, 31], [35, 48], [52, 65], [69, 82]], cap: "M40 26H60V44H40Z", top: 62 },
  { body: "M50 50C76 54 88 72 86 94C84 112 70 121 50 121C30 121 16 112 14 94C12 72 24 54 50 50Z", ribs: [[17, 34], [38, 62], [66, 83]], cap: "M50 14L62 28L56 40H44L38 28Z", top: 55 },
  { body: "M34 52H66L80 116Q81 121 75 121H25Q19 121 20 116Z", ribs: [[22, 40], [44, 56], [60, 78]], cap: "M50 16A13 13 0 1 1 49.900 16Z", top: 56 },
  { body: "M50 48L84 74V104L68 121H32L16 104V74Z", ribs: [[19, 36], [40, 60], [64, 81]], cap: "M36 20H64L58 40H42Z", top: 53 },
] as const;

/** One of the twelve bottles, cut in the page and glazed with the colour of its smell. */
export function Bottle({ id }: { id: string }) {
  const at = NOTES.findIndex((n) => n.id === id);
  const s = SHAPES[at % 4]!;
  const level = 74 + ((at * 7) % 4) * 4;
  return (
    <svg viewBox="0 0 100 128" className={css.bottle} style={{ "--c": NOTES[at]!.color } as React.CSSProperties} aria-hidden="true">
      <clipPath id={`b-${id}`}><path d={s.body} /></clipPath>
      <path className={css.halo} d={s.body} />
      <path className={css.lead} d={s.body} />
      <path className={css.lead} d="M42 40H58V56H42Z" />
      <g clipPath={`url(#b-${id})`}>
        {s.ribs.map(([a, b], i) => (
          <g key={a}>
            <path className={css.air} d={`M${a} ${s.top - 8}H${b}V${level - 3 + (i % 2) * 2}H${a}Z`} />
            <path className={css.liquid} data-k={i % 3} d={`M${a} ${level + 1 + (i % 2) * 2}H${b}V${99 - (i % 2) * 5}H${a}Z`} />
            <path className={css.liquid} data-k={(i + 1) % 3} d={`M${a} ${103 - (i % 2) * 5}H${b}V124H${a}Z`} />
          </g>
        ))}
        <path d={s.body} className={css.rim} />
      </g>
      <path className={css.cap} d={s.cap} />
      <path className={css.collar} d="M44 45H56V51H44Z" />
    </svg>
  );
}
