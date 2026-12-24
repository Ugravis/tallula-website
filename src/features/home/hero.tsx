"use client";
import { useEffect, useRef } from "react";
import { Layers } from "@/components/layers";
import { usePrefs } from "@/lib/prefs";
import css from "./home.module.css";

const EYE = "M-19 2Q-6-15 17-4Q8 14-8 12Q-16 10-19 2Z";

/** Panes of the iris, around the slit. */
const IRIS = Array.from({ length: 12 }, (_, i) => {
  const at = (r: number, a: number) => `${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`;
  const [a, b] = [(i / 12) * 6.2832 + 0.035, ((i + 1) / 12) * 6.2832 - 0.035];
  return `M${at(7, a)}L${at(34, a)}A34 34 0 0 1 ${at(34, b)}L${at(7, b)}Z`;
});

/** The cat, close up. She turns her head to the pointer and her eyes follow it. */
export function Hero() {
  const eyes = useRef<SVGSVGElement>(null);
  const { calm } = usePrefs();
  useEffect(() => {
    if (calm) return;
    const el = eyes.current!;
    const look = (e: PointerEvent) => {
      const b = el.getBoundingClientRect();
      const [dx, dy] = [e.clientX - (b.left + b.width * 0.5625), e.clientY - (b.top + b.height * 0.46)];
      const far = Math.hypot(dx, dy) || 1;
      const pull = Math.min(1, far / 260);
      el.style.setProperty("--gx", `${((dx / far) * 11 * pull).toFixed(2)}px`);
      el.style.setProperty("--gy", `${((dy / far) * 6 * pull).toFixed(2)}px`);
    };
    addEventListener("pointermove", look, { passive: true });
    addEventListener("pointerdown", look, { passive: true });
    return () => {
      removeEventListener("pointermove", look);
      removeEventListener("pointerdown", look);
    };
  }, [calm]);
  const gaze = (
    <svg ref={eyes} viewBox="0 0 1600 1200" className={css.eyes} aria-hidden="true">
      <g transform="translate(900 34) scale(1.72)">
        {[1, -1].map((s) => (
          <g key={s} transform={`translate(${98 * s} 300)`}>
            <g className={css.eye}>
              <clipPath id={`oeil${s}`}><path d={EYE} transform={`scale(${s * 2.25} 2.25)`} /></clipPath>
              <g clipPath={`url(#oeil${s})`}>
                <rect x="-50" y="-40" width="100" height="80" className={css.white} />
                <g className={css.pupil}>
                  {IRIS.map((d, i) => <path key={i} d={d} className={css[`iris${i % 4}`]} />)}
                  <ellipse cx="0" cy="0" rx="7" ry="25" className={css.slit} />
                  <path d="M8-17L19-14L16-5L7-8Z" className={css.spark} />
                </g>
              </g>
            </g>
          </g>
        ))}
      </g>
    </svg>
  );
  return (
    <Layers
      className={css.stage}
      ratio={[4, 3]}
      widths={[800, 1600, 2800]}
      sizes="(max-aspect-ratio: 1/1) 164vw, 134svh"
      sheets={[
        { name: "ciel", near: 10, far: 150, eager: true, over: <span className={css.sweep}><i /></span> },
        { name: "buste", near: -6, far: 60 },
        { name: "tete", near: -17, far: 48, eager: true, alt: "Une chatte noire aux yeux bleus vous regarde bien en face, devant un soleil de vitrail.", over: gaze },
        { name: "museau", near: -30, far: 42 },
      ]}
    />
  );
}
