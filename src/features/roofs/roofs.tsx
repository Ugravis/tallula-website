"use client";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { RealMoon } from "@/components/real-moon";
import { Themed } from "@/components/themed";
import { usePrefs } from "@/lib/prefs";
import { useReading } from "@/lib/reading";
import { drawCat } from "./walk";
import css from "./roofs.module.css";

type Props = { phase: number; moonName: string; dark: boolean; next: string; days: number; texts: { ferme: string; attente: string; scene: string } };

export function Roofs({ phase, moonName, dark, next, days, texts }: Props) {
  const { done } = useReading();
  return (
    <section className={css.scene} data-dark={dark || undefined}>
      <Stars many={dark} cats={dark && done} />
      {!dark && <div className={css.moon}><RealMoon phase={phase} label={`La lune de ce soir, ${moonName}.`} /></div>}
      <Themed name="toits" alt="Des toits d’ardoise et de tuile à perte de vue, des cheminées, un clocher et quelques fenêtres allumées." sizes="(max-aspect-ratio: 3/2) 150svh, 100vw" widths={[1100, 2200]} ratio={[100, 34]} className={css.roofs} />
      <div className={`wrap ${css.words}`}>
        <h1>Les toits</h1>
        {!done ? (
          <><p>{texts.ferme}</p><Link className="btn" href="/recit">Aller au récit</Link></>
        ) : dark ? <p>{texts.scene}</p> : (
          <><p>{texts.attente}</p><p className={css.next}>Prochaine nuit sans lune : <b>{next}</b>, {days <= 1 ? "demain" : `dans ${days} jours`}.</p></>
        )}
      </div>
    </section>
  );
}

/** Night sky, and on moonless nights two black cats walking along the nearest ridge. */
function Stars({ many, cats }: { many: boolean; cats: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { calm, theme } = usePrefs();
  useEffect(() => {
    const cv = ref.current!;
    const g = cv.getContext("2d")!;
    const d = Math.min(2, devicePixelRatio);
    let raf = 0;
    let [w, h] = [0, 0];
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const stars = Array.from({ length: many ? 900 : 130 }, () => {
      // Half of them gather along a slanted band: the Milky Way
      const band = many && rnd() < 0.55;
      const x = rnd();
      return { x, y: band ? 0.62 - x * 0.55 + (rnd() + rnd() + rnd() - 1.5) * 0.17 : rnd() * 0.8, s: rnd() ** 3, p: rnd() * 7 };
    });
    const size = () => {
      [w, h] = [cv.clientWidth, cv.clientHeight];
      [cv.width, cv.height] = [w * d, h * d];
      g.setTransform(d, 0, 0, d, 0, 0);
      if (calm) draw(9000);
    };
    const draw = (t: number) => {
      if (!calm) raf = requestAnimationFrame(draw);
      g.clearRect(0, 0, w, h);
      const roof = Math.max(w * 0.34, h * 0.51);
      if (theme === "nuit") {
        const skyline = h - roof * 0.66;
        g.fillStyle = "#dfeaff";
        for (const s of stars) {
          if (s.y * h > skyline) continue;
          g.globalAlpha = (0.25 + 0.75 * s.s) * (0.72 + 0.28 * Math.sin(t / 700 + s.p * 9));
          g.beginPath();
          g.arc(s.x * w, s.y * h, 0.45 + s.s * 1.25, 0, 7);
          g.fill();
        }
        g.globalAlpha = 1;
      }
      if (!cats) return;
      const y = h - roof * 0.045;
      const size = Math.min(150, Math.max(74, w * 0.085));
      const span = w + size * 7;
      const x = calm ? w * 0.52 : ((t / 1000) * size * 0.42) % span - size * 2.2;
      drawCat(g, x, y, size, t / 1000, 0, theme === "nuit");
      drawCat(g, x - size * 1.75, y, size * 0.93, t / 1000 + 0.37, 1.7, theme === "nuit");
    };
    size();
    if (!calm) raf = requestAnimationFrame(draw);
    addEventListener("resize", size);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("resize", size);
    };
  }, [many, cats, calm, theme]);
  return <canvas ref={ref} className={css.sky} aria-hidden="true" />;
}
