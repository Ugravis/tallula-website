"use client";
import { useEffect } from "react";
import { usePrefs } from "./prefs";

/**
 * Gives an element the numbers its layers move by, as CSS variables without unit: `--px` and `--py` follow the pointer
 * from -1 to 1, `--sy` is the scroll past the element, in viewport heights. Nothing moves in calm mode.
 */
export function useParallax(ref: React.RefObject<HTMLElement | null>): void {
  const { calm } = usePrefs();
  useEffect(() => {
    const el = ref.current!;
    if (calm || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const goal = { px: 0, py: 0, sy: 0 };
    const now = { ...goal };
    let raf = 0;
    let seen = false;
    const frame = () => {
      raf = 0;
      let left = 0;
      for (const k of ["px", "py", "sy"] as const) {
        const d = goal[k] - now[k];
        now[k] += k === "sy" ? d : d * 0.07;
        left = Math.max(left, k === "sy" ? 0 : Math.abs(d));
        el.style.setProperty(`--${k}`, now[k].toFixed(4));
      }
      if (seen && left > 0.002) raf = requestAnimationFrame(frame);
    };
    const wake = () => void (seen && (raf ||= requestAnimationFrame(frame)));
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      goal.px = (e.clientX / innerWidth) * 2 - 1;
      goal.py = (e.clientY / innerHeight) * 2 - 1;
      wake();
    };
    const scroll = () => {
      if (!seen) return;
      goal.sy = Math.max(-1.2, Math.min(1.6, -el.getBoundingClientRect().top / innerHeight));
      wake();
    };
    const watch = new IntersectionObserver(([e]) => {
      seen = e!.isIntersecting;
      scroll();
    }, { rootMargin: "20%" });
    watch.observe(el);
    addEventListener("pointermove", move, { passive: true });
    addEventListener("scroll", scroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      watch.disconnect();
      removeEventListener("pointermove", move);
      removeEventListener("scroll", scroll);
      for (const k of ["px", "py", "sy"]) el.style.removeProperty(`--${k}`);
    };
  }, [ref, calm]);
}
