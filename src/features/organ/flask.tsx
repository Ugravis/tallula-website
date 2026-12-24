"use client";
import { useEffect, useImperativeHandle, useRef } from "react";
import { usePrefs } from "@/lib/prefs";
import css from "./organ.module.css";

const [W, H] = [420, 470];
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
/** Round-bellied bottle, in canvas units. */
const outline = () => {
  const p = new Path2D();
  p.moveTo(178, 96);
  p.lineTo(178, 168);
  p.bezierCurveTo(176, 196, 62, 214, 62, 322);
  p.bezierCurveTo(62, 408, 116, 440, 210, 440);
  p.bezierCurveTo(304, 440, 358, 408, 358, 322);
  p.bezierCurveTo(358, 214, 244, 196, 242, 168);
  p.lineTo(242, 96);
  p.closePath();
  return p;
};
type Ink = { x: number; y: number; r: number; c: string; life: number; vx: number };

/** The bottle that fills: a liquid surface on springs, drops that fall in and spread as ink. */
export function Flask({ color, level, ref }: { color: string; level: number; ref: React.Ref<{ drop: (c: string) => void }> }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const goal = useRef({ color, level });
  const falling = useRef<{ y: number; v: number; c: string }[]>([]);
  const wake = useRef(() => {});
  const { calm, theme } = usePrefs();
  useEffect(() => {
    goal.current = { color, level };
    wake.current();
  }, [color, level]);
  useImperativeHandle(ref, () => ({ drop: (c) => { falling.current.push({ y: 20, v: 2, c }); wake.current(); } }), []);

  useEffect(() => {
    const cv = canvas.current!;
    const d = Math.min(2, devicePixelRatio);
    [cv.width, cv.height] = [W * d, H * d];
    const g = cv.getContext("2d")!;
    g.scale(d, d);
    const glass = outline();
    const lead = new Path2D("M178 170H242M210 96V440M50 262Q210 226 370 262M50 330Q210 300 370 330M50 392Q210 372 370 392M128 200Q92 320 140 440M292 200Q328 320 280 440");
    const paper = getComputedStyle(document.documentElement).getPropertyValue("--bg");
    const N = 48;
    const y = new Float32Array(N);
    const v = new Float32Array(N);
    let ink: Ink[] = [];
    let tint = rgb(goal.current.color);
    let fill = goal.current.level;
    let raf = 0;
    let rest = 0;
    const night = theme === "nuit";

    const draw = (t: number) => {
      raf = 0;
      const want = rgb(goal.current.color);
      const k = calm ? 1 : 0.05;
      tint = tint.map((c, i) => c + (want[i]! - c) * k) as typeof tint;
      fill += (goal.current.level - fill) * k;
      const top = 432 - Math.min(1, fill) * 226;
      for (let i = 0; i < N; i++) {
        const l = y[Math.max(0, i - 1)]!;
        const r = y[Math.min(N - 1, i + 1)]!;
        v[i] = (v[i]! + (l + r - 2 * y[i]!) * 0.22 - y[i]! * 0.012) * 0.972;
      }
      for (let i = 0; i < N; i++) y[i]! += v[i]!;
      g.clearRect(0, 0, W, H);
      g.save();
      g.clip(glass);
      g.fillStyle = night ? "rgba(168,190,255,.2)" : "rgba(255,255,255,.75)";
      g.fillRect(0, 0, W, H);
      const [r, gg, b] = tint.map(Math.round);
      if (fill > 0.004) {
        const surface = new Path2D();
        surface.moveTo(50, H);
        for (let i = 0; i < N; i++) surface.lineTo(50 + (i * 320) / (N - 1), top + y[i]! + (calm ? 0 : Math.sin(t / 700 + i / 5) * 1.6));
        surface.lineTo(370, H);
        surface.closePath();
        const grad = g.createLinearGradient(0, top, 0, 440);
        grad.addColorStop(0, `rgba(${r},${gg},${b},${night ? 0.72 : 0.62})`);
        grad.addColorStop(1, `rgba(${r! * 0.45},${gg! * 0.45},${b! * 0.5},.95)`);
        g.fillStyle = grad;
        g.fill(surface);
        g.clip(surface);
        for (const q of ink) {
          q.y += 0.5;
          q.x += q.vx;
          q.r += 0.55;
          q.life -= 0.006;
          const s = g.createRadialGradient(q.x, q.y, 0, q.x, q.y, q.r);
          s.addColorStop(0, `${q.c}${Math.round(Math.max(0, q.life) * 190).toString(16).padStart(2, "0")}`);
          s.addColorStop(1, `${q.c}00`);
          g.fillStyle = s;
          g.fillRect(0, 0, W, H);
        }
        ink = ink.filter((q) => q.life > 0);
        const glow = g.createRadialGradient(286, 390, 4, 286, 390, 120);
        glow.addColorStop(0, `rgba(${Math.min(255, r! * 1.5 + 40)},${Math.min(255, gg! * 1.5 + 30)},${Math.min(255, b! * 1.5 + 30)},.55)`);
        glow.addColorStop(1, "transparent");
        g.fillStyle = glow;
        g.fillRect(0, 0, W, H);
      }
      g.restore();
      for (const q of falling.current) {
        q.v += 0.5;
        q.y += q.v;
        g.fillStyle = q.c;
        g.beginPath();
        g.ellipse(210, q.y, 5.5, 8.5, 0, 0, 7);
        g.fill();
        if (q.y > Math.min(top, 430)) {
          v[24]! += 9;
          v[23]! += 6;
          v[25]! += 6;
          for (let i = 0; i < 6; i++) ink.push({ x: 210 + (Math.random() - 0.5) * 60, y: top + 10 + Math.random() * 26, r: 12 + Math.random() * 16, c: q.c, life: 1, vx: (Math.random() - 0.5) * 1.3 });
        }
      }
      falling.current = falling.current.filter((q) => q.y <= Math.min(top, 430));

      // The paper between the panes, in the colour of the page, and the gold collar
      g.save();
      g.clip(glass);
      g.strokeStyle = paper;
      g.lineWidth = 6;
      g.stroke(lead);
      g.restore();
      g.fillStyle = night ? "#f3c463" : "#c98a2e";
      for (let i = 0; i < 4; i++) g.fillRect(172 + i * 20, 78, 15, 13);
      g.fillStyle = night ? "#ffe3a0" : "#e0a748";
      g.beginPath();
      g.moveTo(186, 72);
      g.lineTo(178, 44);
      g.lineTo(207, 24);
      g.lineTo(207, 72);
      g.moveTo(213, 72);
      g.lineTo(213, 24);
      g.lineTo(242, 44);
      g.lineTo(234, 72);
      g.fill();

      const still = Math.abs(goal.current.level - fill) < 0.002 && !ink.length && !falling.current.length && Math.abs(tint[0] - want[0]) + Math.abs(tint[1] - want[1]) + Math.abs(tint[2] - want[2]) < 2;
      rest = still ? rest + 1 : 0;
      if (calm ? !still : rest < 600) raf = requestAnimationFrame(draw);
    };
    wake.current = () => {
      rest = 0;
      raf ||= requestAnimationFrame(draw);
    };
    wake.current();
    return () => cancelAnimationFrame(raf);
  }, [calm, theme]);
  return <canvas ref={canvas} className={css.flask} style={{ aspectRatio: `${W} / ${H}` }} aria-hidden="true" />;
}
