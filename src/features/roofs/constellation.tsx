"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useMedia } from "@/lib/browser";
import { Heart } from "@/features/comments/heart";
import css from "./constellation.module.css";

export type Word = { id: number; name: string; body: string; hearts: number };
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
      out.push({ ...w, x, y, size: 0.6 + rnd() * 0.5 });
      break;
    }
  }
  return out;
}

/** Every word of the guest book is a star above the roofs, joined to its neighbours. Hovering shows it, a click keeps it open. */
export function Constellation({ words }: { words: Word[] }) {
  const [open, setOpen] = useState(0);
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !list.current?.contains(e.target as Node)) setOpen(0);
    };
    addEventListener("pointerdown", away);
    addEventListener("keydown", away);
    return () => {
      removeEventListener("pointerdown", away);
      removeEventListener("keydown", away);
    };
  }, [open]);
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
      <ul ref={list} aria-label="Constellation des lecteurs">
        {linked.map((s) => (
          <li key={s.id} style={{ left: `${s.x}%`, top: `${s.y}%`, "--at": s.x, "--c": PANES[s.id % 6], "--s": s.size } as React.CSSProperties} data-side={s.x > 60 ? "left" : undefined} data-up={s.y > 45 || undefined} data-open={open === s.id || undefined}>
            <button type="button" aria-expanded={open === s.id} aria-label={`Le mot de ${s.name}`} onClick={() => setOpen(open === s.id ? 0 : s.id)}><i /></button>
            <div className={css.word}><b>{s.name}</b><p>{s.body}</p><footer><Heart id={s.id} name={s.name} hearts={s.hearts} /><Link href={`/livre-d-or#mot-${s.id}`}>Lire dans le livre d’or</Link></footer></div>
          </li>
        ))}
      </ul>
    </div>
  );
}
