"use client";
import { useEffect, useRef, useState } from "react";
import { Gaze } from "@/components/gaze";
import { media } from "@/lib/media";
import { getPrefs, usePrefs } from "@/lib/prefs";
import { ring } from "@/lib/sound";
import css from "./ending.module.css";

const [W, H] = [1600, 1200];
const LAYERS = ["ciel", "buste", "tete", "museau"];
const LONG = 4600;

type Shard = { d: [number, number][]; cx: number; cy: number; dx: number; dy: number; turn: number; at: number };
/** Irregular triangles that cover the picture, each with the place it comes from. The ones near the eyes arrive last. */
function shatter(): Shard[] {
  let seed = 41;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const [nx, ny] = [11, 8];
  const grid = Array.from({ length: ny + 1 }, (_, y) =>
    Array.from({ length: nx + 1 }, (_, x): [number, number] => [
      ((x + (x % nx ? (rnd() - 0.5) * 0.72 : 0)) / nx) * W,
      ((y + (y % ny ? (rnd() - 0.5) * 0.72 : 0)) / ny) * H,
    ]),
  );
  const out: Shard[] = [];
  for (let y = 0; y < ny; y++)
    for (let x = 0; x < nx; x++) {
      const [a, b, c, d] = [grid[y]![x]!, grid[y]![x + 1]!, grid[y + 1]![x + 1]!, grid[y + 1]![x]!];
      for (const t of rnd() > 0.5 ? [[a, b, c], [a, c, d]] : [[a, b, d], [b, c, d]]) {
        const cx = (t[0]![0] + t[1]![0] + t[2]![0]) / 3;
        const cy = (t[0]![1] + t[1]![1] + t[2]![1]) / 3;
        const far = Math.hypot(cx - 900, cy - 550) / 1100;
        const way = rnd() * 6.2832;
        const long = 260 + rnd() * 620;
        out.push({ d: t, cx, cy, dx: Math.cos(way) * long, dy: Math.sin(way) * long + 160, turn: (rnd() - 0.5) * 5, at: Math.max(0, 0.62 - far * 0.62) + rnd() * 0.12 });
      }
    }
  return out;
}

/** After the last line, the stained glass of the home page comes together pane by pane, and she opens her eyes. */
export function Ending() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { calm, theme } = usePrefs();
  const [awake, setAwake] = useState(false);
  const played = useRef(false);
  useEffect(() => {
    const cv = canvas.current!;
    const g = cv.getContext("2d")!;
    let raf = 0;
    let off = false;
    const whole = document.createElement("canvas");
    const watch = new IntersectionObserver(([e]) => {
      if (!e!.isIntersecting) return;
      watch.disconnect();
      void play();
    }, { threshold: 0.4 });

    async function play() {
      const size = Math.min(1600, Math.round(cv.clientWidth * Math.min(2, devicePixelRatio)));
      const k = size / W;
      [cv.width, cv.height] = [whole.width, whole.height] = [size, Math.round(H * k)];
      const sheets = await Promise.all(LAYERS.map(async (n) => {
        const img = new Image();
        img.src = media(`${n}-${theme}-${size > 800 ? 1600 : 800}.avif`);
        await img.decode().catch(() => {});
        return img;
      }));
      if (off) return;
      const w = whole.getContext("2d")!;
      for (const s of sheets) if (s.naturalWidth) w.drawImage(s, 0, 0, whole.width, whole.height);
      const still = () => {
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.clearRect(0, 0, cv.width, cv.height);
        g.drawImage(whole, 0, 0);
        played.current = true;
        setAwake(true);
      };
      if (calm || played.current) return still();
      const shards = shatter();
      if (getPrefs().sound) [0, 900, 1700, 2600, 3500].forEach((t, i) => setTimeout(() => !off && ring([[587.33, 880], [659.25], [783.99, 1174.66], [880], [587.33, 880, 1174.66]][i]!, 0.3), t));
      const lead = theme === "nuit" ? "#05070d" : "#21163a";
      const start = performance.now();
      const draw = (now: number) => {
        const t = (now - start) / LONG;
        if (t >= 1.12) return still();
        raf = requestAnimationFrame(draw);
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.clearRect(0, 0, cv.width, cv.height);
        for (const s of shards) {
          const q = Math.min(1, Math.max(0, (t - s.at) / 0.3));
          if (q <= 0) continue;
          const left = (1 - q) ** 3;
          g.setTransform(k, 0, 0, k, 0, 0);
          g.translate(s.cx + s.dx * left, s.cy + s.dy * left);
          g.rotate(s.turn * left);
          g.scale(1 - left * 0.35, 1 - left * 0.35);
          g.translate(-s.cx, -s.cy);
          g.globalAlpha = Math.min(1, q * 3);
          g.beginPath();
          s.d.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
          g.closePath();
          g.save();
          g.clip();
          g.drawImage(whole, 0, 0, W, H);
          g.restore();
          // The lead between the panes melts once everything is in place
          g.globalAlpha *= Math.min(1, Math.max(0, (1.1 - t) * 6)) * (0.35 + 0.65 * left);
          g.strokeStyle = lead;
          g.lineWidth = 5;
          g.stroke();
        }
        g.globalAlpha = 1;
      };
      raf = requestAnimationFrame(draw);
    }
    watch.observe(cv);
    return () => {
      off = true;
      cancelAnimationFrame(raf);
      watch.disconnect();
    };
  }, [calm, theme]);
  return (
    <div className={css.glass} role="img" aria-label="La chatte noire de l’accueil, en vitrail. Elle ouvre les yeux.">
      <canvas ref={canvas} width={W} height={H} />
      <Gaze view={[W, H]} at={[900, 550]} apart={168.56} scale={1.72} closed={!awake} />
    </div>
  );
}
