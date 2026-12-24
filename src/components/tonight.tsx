"use client";
import Link from "next/link";
import { useMounted, useParam } from "@/lib/browser";
import { moonAt } from "@/lib/moon";
import { PaperMoon } from "./paper-moon";
import css from "./tonight.module.css";

const STARS = [[12, 30, 5], [34, 74, 3], [52, 16, 4], [70, 82, 5], [88, 40, 4], [97, 78, 3], [24, 94, 3], [78, 8, 3]] as const;

/**
 * A corner of tonight's sky at the top of every page: the real moon, at its real phase.
 * When there is none, more stars come out, and someone uses the dark to look at you.
 * `?lune=0.25` shows another evening (0 is the new moon, 0.5 the full one).
 */
export function Tonight() {
  const mounted = useMounted();
  const asked = useParam("lune");
  if (!mounted) return null;
  const moon = moonAt(new Date());
  const other = asked === null || asked === "" || Number.isNaN(+asked) ? null : Math.abs(+asked) % 1;
  const phase = other ?? moon.phase;
  if (other === null ? moon.dark : phase < 0.05 || phase > 0.95)
    return (
      <Link href="/les-toits" className={css.dark} aria-label="Nuit sans lune : quelqu’un vous regarde, sur les toits" title="Nuit sans lune">
        {STARS.map(([x, y, s], i) => <i key={x} style={{ left: `${x}%`, top: `${y}%`, width: s, height: s, animationDelay: `${i * -0.7}s` }} />)}
        <svg viewBox="0 0 80 40" aria-hidden="true"><path d="M8 20Q21 6 34 18Q24 32 12 28Z" /><path d="M72 20Q59 6 46 18Q56 32 68 28Z" /><ellipse cx="22" cy="20" rx="2.4" ry="8" /><ellipse cx="58" cy="20" rx="2.4" ry="8" /></svg>
      </Link>
    );
  return <div className={css.moon} title={other === null ? `Ce soir : ${moon.name}` : undefined}><PaperMoon phase={phase} label={other === null ? `La lune de ce soir : ${moon.name}.` : "La lune d’un autre soir."} /></div>;
}
