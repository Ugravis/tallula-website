"use client";
import { useEffect, useRef } from "react";
import { Layers } from "@/components/layers";
import { usePrefs } from "@/lib/prefs";
import css from "./home.module.css";

const EYE = "M-19 2Q-6-15 17-4Q8 14-8 12Q-16 10-19 2Z";

/** The cat on her roof, in front of the moon. Her eyes follow the pointer. */
export function Hero() {
  const eyes = useRef<SVGSVGElement>(null);
  const { calm } = usePrefs();
  useEffect(() => {
    if (calm) return;
    const el = eyes.current!;
    const look = (e: PointerEvent) => {
      const b = el.getBoundingClientRect();
      const [dx, dy] = [e.clientX - (b.left + b.width * 0.55), e.clientY - (b.top + b.height * 0.42)];
      const far = Math.hypot(dx, dy) || 1;
      const pull = Math.min(1, far / 160);
      el.style.setProperty("--gx", `${((dx / far) * 6 * pull).toFixed(2)}px`);
      el.style.setProperty("--gy", `${((dy / far) * 3 * pull).toFixed(2)}px`);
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
      <g transform="translate(880 849) scale(1.42)">
        {[[-27, 1], [27, -1]].map(([x, s]) => (
          <g key={x} transform={`translate(${x} -248)`}>
            <g className={css.eye}>
              <clipPath id={`oeil${s}`}><path d={EYE} transform={`scale(${s} 1)`} /></clipPath>
              <path d={EYE} transform={`scale(${s} 1)`} className={css.iris} />
              <g clipPath={`url(#oeil${s})`}><g className={css.pupil}><ellipse cx="0" cy="0" rx="12" ry="11" /><ellipse cx="0" cy="0" rx="3.4" ry="10" /></g></g>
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
      widths={[700, 1400]}
      sizes="(max-aspect-ratio: 1/1) 175vw, 134svh"
      sheets={[
        { name: "ciel", near: 6, far: 190, eager: true, over: <span className={css.sweep}><i /></span> },
        { name: "loin", near: 14, far: 120 },
        { name: "pres", near: 24, far: 70 },
        { name: "toit", near: 38, far: 0, eager: true, alt: "Une chatte noire aux yeux bleus, assise sur un toit devant une lune de vitrail.", over: gaze },
        { name: "glycine", near: 60, far: -90 },
      ]}
    />
  );
}
