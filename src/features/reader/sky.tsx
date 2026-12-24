"use client";
import { useEffect, useRef } from "react";
import { usePrefs } from "@/lib/prefs";
import type { Voice } from "@/lib/story";
import css from "./reader.module.css";

const VOICES: Voice[] = ["elle", "chatte", "coureur", "lune", "nuit"];

/** What surrounds the text: one tint per voice, rain when the runner speaks, stars for the moon. */
export function Sky({ voice }: { voice: Voice }) {
  const { calm, contrast } = usePrefs();
  return (
    <div className={css.sky} aria-hidden="true">
      {VOICES.map((v) => <i key={v} data-tint={v} data-on={v === voice || undefined} />)}
      <span className={css.lamps} data-on={voice === "coureur" || undefined}><b /><b /></span>
      {!calm && !contrast && <Weather voice={voice} />}
    </div>
  );
}

type Bit = { x: number; y: number; v: number; s: number };
function Weather({ voice }: { voice: Voice }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const now = useRef(voice);
  useEffect(() => void (now.current = voice), [voice]);
  useEffect(() => {
    const cv = ref.current!;
    const g = cv.getContext("2d")!;
    let raf = 0;
    let rain = 0;
    let stars = 0;
    let drops: Bit[] = [];
    let sky: Bit[] = [];
    const size = () => {
      const d = Math.min(devicePixelRatio, 1.5);
      [cv.width, cv.height] = [innerWidth * d, innerHeight * d];
      g.setTransform(d, 0, 0, d, 0, 0);
      const make = (n: number): Bit[] => Array.from({ length: n }, () => ({ x: Math.random() * innerWidth * 1.15, y: Math.random() * innerHeight, v: Math.random(), s: Math.random() }));
      drops = make(Math.min(120, innerWidth / 11));
      sky = make(Math.min(170, innerWidth / 8));
    };
    const draw = (t: number) => {
      raf = requestAnimationFrame(draw);
      rain += ((now.current === "coureur" ? 1 : 0) - rain) * 0.02;
      stars += ((now.current === "lune" || now.current === "nuit" ? 1 : 0) - stars) * 0.02;
      if (rain < 0.01 && stars < 0.01 && !cv.dataset.wet) return;
      cv.dataset.wet = rain > 0.01 || stars > 0.01 ? "1" : "";
      g.clearRect(0, 0, innerWidth, innerHeight);
      const ink = getComputedStyle(cv).color;
      g.strokeStyle = g.fillStyle = ink;
      for (const b of drops) {
        const v = 9 + b.v * 11;
        b.y += v;
        b.x -= v * 0.12;
        if (b.y > innerHeight) [b.x, b.y] = [Math.random() * innerWidth * 1.15, -30];
        g.globalAlpha = rain * (0.1 + b.s * 0.2);
        g.lineWidth = 0.6 + b.s * 0.7;
        g.beginPath();
        g.moveTo(b.x, b.y);
        g.lineTo(b.x - v * 0.26, b.y + v * 2.1);
        g.stroke();
      }
      for (const b of sky) {
        g.globalAlpha = stars * (0.15 + 0.6 * b.v) * (0.65 + 0.35 * Math.sin(t / 900 + b.s * 40));
        g.beginPath();
        g.arc(b.x, b.y, 0.4 + b.s * 1.1, 0, 7);
        g.fill();
      }
    };
    size();
    raf = requestAnimationFrame(draw);
    addEventListener("resize", size);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("resize", size);
    };
  }, []);
  return <canvas ref={ref} />;
}
