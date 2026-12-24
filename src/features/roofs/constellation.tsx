"use client";
import Link from "next/link";
import { useMedia } from "@/lib/browser";
import css from "./constellation.module.css";

export type Word = { id: number; name: string; body: string };
const PANES = ["#fff4d0", "#ffdc8c", "#f0a0c8", "#b9a4ff", "#8fb6ff", "#9fe0f0"];

type Star = Word & { x: number; y: number; size: number };
/** The same word always lights the same star. Stars keep away from the text, the moon and each other. */
function place(words: Word[], wide: boolean): Star[] {
  const out: Star[] = [];
  for (const w of words) {
    let seed = (w.id * 7919 + 13) % 2147483647;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    rnd();
    for (let k = 0; k < 60; k++) {
      const x = 4 + rnd() * 92;
      const y = wide ? (x < 44 ? 55 + rnd() * 12 : 13 + rnd() * 53) : 61 + rnd() * 16;
      const moon = wide && x > 68 && x < 92 && y < 43;
      const [ax, ay] = wide ? [14.4, 9] : [3.9, 8.4];
      if (moon || (k < 50 && out.some((s) => Math.hypot((s.x - x) * ax, (s.y - y) * ay) < (wide ? 42 : 30)))) continue;
      out.push({ ...w, x, y, size: 0.8 + rnd() * 0.7 });
      break;
    }
  }
  return out;
}

/** Every word of the guest book is a star above the roofs, joined to its neighbours. */
export function Constellation({ words }: { words: Word[] }) {
  const wide = useMedia("(min-aspect-ratio: 1/1)", true);
  const stars = place(words, wide);
  const linked = stars.slice(0, wide ? 32 : 12);
  // Each star is tied to the nearest one before it: figures appear by themselves
  const lines = linked.slice(1).map((s, i) => {
    const far = (o: Star) => Math.hypot((o.x - s.x) * (wide ? 1.6 : 0.5), o.y - s.y);
    return [s, linked.slice(0, i + 1).reduce((a, b) => (far(b) < far(a) ? b : a))] as const;
  });
  return (
    <div className={css.field}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">{lines.map(([a, b]) => <path key={a.id} d={`M${a.x} ${a.y}L${b.x} ${b.y}`} />)}</svg>
      {stars.slice(linked.length).map((s) => <i key={s.id} style={{ left: `${s.x}%`, top: `${s.y}%`, "--c": PANES[s.id % 6], "--s": s.size * 0.7 } as React.CSSProperties} />)}
      <ul aria-label="Constellation des lecteurs">
        {linked.map((s) => (
          <li key={s.id} style={{ left: `${s.x}%`, top: `${s.y}%`, "--c": PANES[s.id % 6], "--s": s.size } as React.CSSProperties} data-side={s.x > 60 ? "left" : undefined}>
            <Link href={`/livre-d-or#mot-${s.id}`} aria-label={`Le mot de ${s.name} : ${s.body}`}><i /><span aria-hidden="true"><b>{s.name}</b> {s.body}</span></Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
