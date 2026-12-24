"use client";
import { useEffect, useId, useRef } from "react";
import { usePrefs } from "@/lib/prefs";
import css from "./gaze.module.css";

const EYE = "M-19 2Q-6-15 17-4Q8 14-8 12Q-16 10-19 2Z";

/** Panes of the iris, around the slit. */
const IRIS = Array.from({ length: 12 }, (_, i) => {
  const at = (r: number, a: number) => `${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`;
  const [a, b] = [(i / 12) * 6.2832 + 0.035, ((i + 1) / 12) * 6.2832 - 0.035];
  return `M${at(7, a)}L${at(34, a)}A34 34 0 0 1 ${at(34, b)}L${at(7, b)}Z`;
});

type Props = {
  /** Size of the drawing the eyes are laid over. */
  view: [number, number];
  /** Middle of the two eyes in that drawing, distance from there to each eye, and their scale (1 is 85 wide). */
  at: [number, number];
  apart: number;
  scale: number;
  /** The seated cat has her eyes the other way round. */
  flip?: boolean;
  closed?: boolean;
};

/** The two eyes of the cat, laid over a drawing that has none. They follow the pointer, or the finger. */
export function Gaze({ view, at, apart, scale, flip = false, closed = false }: Props) {
  const eyes = useRef<SVGSVGElement>(null);
  const id = useId();
  const { calm } = usePrefs();
  const [vw, vh] = view;
  const [cx, cy] = at;
  useEffect(() => {
    if (calm) return;
    const el = eyes.current!;
    const pupils = el.querySelectorAll<SVGGElement>(`.${css.pupil}`);
    const look = (e: PointerEvent) => {
      const b = el.getBoundingClientRect();
      const [dx, dy] = [e.clientX - (b.left + (b.width * cx) / vw), e.clientY - (b.top + (b.height * cy) / vh)];
      const far = Math.hypot(dx, dy) || 1;
      const pull = Math.min(1, far / 260);
      const at = `${((dx / far) * 11 * pull).toFixed(2)}px ${((dy / far) * 6 * pull).toFixed(2)}px`;
      for (const p of pupils) p.style.translate = at;
    };
    addEventListener("pointermove", look, { passive: true });
    addEventListener("pointerdown", look, { passive: true });
    return () => {
      removeEventListener("pointermove", look);
      removeEventListener("pointerdown", look);
    };
  }, [calm, vw, vh, cx, cy]);
  return (
    <svg ref={eyes} viewBox={`0 0 ${vw} ${vh}`} className={css.eyes} data-closed={closed || undefined} aria-hidden="true">
      {[1, -1].map((s) => (
        <g key={s} transform={`translate(${cx + apart * s} ${cy}) scale(${scale})`}>
          <g className={css.eye}>
            <clipPath id={`${id}${s}`}><path d={EYE} transform={`scale(${s * 2.25 * (flip ? -1 : 1)} 2.25)`} /></clipPath>
            <g><g clipPath={`url(#${id}${s})`}>
              <rect x="-50" y="-40" width="100" height="80" className={css.white} />
              <g className={css.pupil}>
                {IRIS.map((d, i) => <path key={i} d={d} className={css[`iris${i % 4}`]} />)}
                <ellipse cx="0" cy="0" rx="7" ry="25" className={css.slit} />
                <path d="M8-17L19-14L16-5L7-8Z" className={css.spark} />
              </g>
            </g></g>
          </g>
        </g>
      ))}
    </svg>
  );
}
