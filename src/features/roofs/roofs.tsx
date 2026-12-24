"use client";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { PaperMoon } from "@/components/paper-moon";
import { Rich } from "@/components/rich";
import { Themed } from "@/components/themed";
import { useParallax } from "@/lib/parallax";
import { usePrefs } from "@/lib/prefs";
import { useReading } from "@/lib/reading";
import { setMood, toggleSound, useSound } from "@/lib/sound";
import { drawCat } from "./walk";
import css from "./roofs.module.css";

type Props = { phase: number; moonName: string; dark: boolean; next: string; days: number; texts: { ferme: string; attente: string; scene: string; grenierTitre: string; grenierTexte: string } };
const SHEETS = [
  { name: "toits-loin", near: 7, far: 90, alt: "Des toits de verre et de papier à perte de vue, un clocher et quelques fenêtres allumées." },
  { name: "toits-milieu", near: 16, far: 45, alt: "" },
  { name: "toits-devant", near: 30, far: 0, alt: "" },
];

export function Roofs({ phase, moonName, dark, next, days, texts }: Props) {
  const { done } = useReading();
  const scene = useRef<HTMLElement>(null);
  useParallax(scene);
  return (
    <>
      <section ref={scene} className={css.scene}>
        <canvas className={css.sky} aria-hidden="true" />
        {!dark && <div className={css.moon}><PaperMoon phase={phase} label={`La lune de ce soir, ${moonName}.`} /></div>}
        {SHEETS.map((s) => (
          <div key={s.name} className={css.sheet} style={{ "--near": s.near, "--far": s.far } as React.CSSProperties}>
            <Themed name={s.name} alt={s.alt} sizes="max(100vw, 150svh)" widths={[1200, 2400, 3600]} ratio={[8, 3]} />
          </div>
        ))}
        <canvas className={css.life} aria-hidden="true" />
        <Life scene={scene} many={dark} cats={dark && done} />
        <div className={`wrap ${css.words}`}>
          <h1>Les toits</h1>
          {!done ? (
            <><p>{texts.ferme}</p><Link className="btn" href="/recit">Aller au récit</Link></>
          ) : dark ? <p>{texts.scene}</p> : (
            <><p>{texts.attente}</p><p className={css.next}>Prochaine nuit sans lune : <b>{next}</b>, {days <= 1 ? "demain" : `dans ${days} jours`}.</p></>
          )}
        </div>
        <a className={css.hatch} href="#grenier">Une lucarne est restée ouverte</a>
      </section>
      <Concert title={texts.grenierTitre} text={texts.grenierTexte} />
    </>
  );
}

const BAND = [
  { name: "scene-batterie", at: css.drums, near: 6, ratio: [31, 28], widths: [620, 1240] },
  { name: "scene-guitare", at: css.guitar, near: 12, ratio: [6, 7], widths: [480, 1000] },
  { name: "scene-basse", at: css.bass, near: 12, ratio: [6, 7], widths: [480, 1000] },
  { name: "scene-chant", at: css.voice, near: 18, ratio: [6, 7], widths: [480, 1000] },
] as const;

/** Under the roof, a band plays for the cats. Coming near changes the music of the whole site. */
function Concert({ title, text }: { title: string; text: string }) {
  const stage = useRef<HTMLDivElement>(null);
  const playing = useSound();
  useParallax(stage);
  useEffect(() => {
    const watch = new IntersectionObserver(([e]) => setMood(e!.isIntersecting ? "concert" : "toits"), { rootMargin: "-35% 0px" });
    watch.observe(stage.current!.parentElement!);
    return () => watch.disconnect();
  }, []);
  const near = (v: number) => ({ "--near": v }) as React.CSSProperties;
  return (
    <section id="grenier" className={css.attic} aria-labelledby="grenier-titre" data-playing={playing || undefined}>
      <div ref={stage} className={css.under}>
        <Themed name="scene-fond" alt="Un grenier transformé en salle de concert, tout en verre rouge. Un groupe de rock en ombres chinoises joue devant un premier rang de chats." sizes="(max-width: 700px) 38rem, 74rem" widths={[800, 1600, 2800]} ratio={[8, 5]} />
        {["a", "b"].map((x) => <div key={x} className={`${css.lights} ${x === "b" ? css.off : ""}`}><Themed name={`scene-feux-${x}`} alt="" sizes="(max-width: 700px) 38rem, 74rem" widths={[800, 1600]} ratio={[8, 5]} /></div>)}
        {BAND.map((p) => (
          <div key={p.name} className={`${css.player} ${p.at}`} style={near(p.near)}>
            <Themed name={p.name} alt="" sizes="(max-width: 700px) 12rem, 24rem" widths={[...p.widths]} ratio={[...p.ratio]} />
          </div>
        ))}
        <div className={css.crowd} style={near(34)}><Themed name="scene-public" alt="" sizes="(max-width: 700px) 38rem, 74rem" widths={[800, 1600, 2800]} ratio={[80, 21]} /></div>
      </div>
      <div className={`wrap ${css.song}`}>
        <button type="button" className="btn full" aria-pressed={playing} onClick={() => void toggleSound()}>{playing ? "Couper le son" : "Monter le son"}</button>
        <h2 id="grenier-titre">{title}</h2>
        <div className="prose lede"><Rich text={text} /></div>
        <a className="btn" href="https://indo.fr/" target="_blank" rel="noopener noreferrer">Le site officiel d’Indochine<span className="sr"> (nouvel onglet)</span></a>
      </div>
    </section>
  );
}

const PANES = ["#fff4d0", "#ffdc8c", "#f0a0c8", "#b9a4ff", "#8fb6ff", "#9fe0f0"];
/** The ridge is drawn at 560 of 900 in the nearest sheet, the chimneys at these shares of its width. */
const RIDGE = 560 / 900;
const CHIMNEYS = [[0.1383, 0.361], [0.18, 0.361], [0.4687, 0.405], [0.8292, 0.328], [0.8604, 0.328]] as const;

/** What moves above the roofs: panes of starlight, smoke, a shooting star, eyes in the dark, and on moonless nights the cats. */
function Life({ scene, many, cats }: { scene: React.RefObject<HTMLElement | null>; many: boolean; cats: boolean }) {
  const { calm, theme } = usePrefs();
  useEffect(() => {
    const [sky, life] = scene.current!.querySelectorAll("canvas");
    const front = scene.current!.querySelectorAll<HTMLElement>(`.${css.sheet}`)[2]!;
    const [g, f] = [sky!.getContext("2d")!, life!.getContext("2d")!];
    const d = Math.min(2, devicePixelRatio);
    const night = theme === "nuit";
    let raf = 0;
    let seen = true;
    let [w, h] = [0, 0];
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const stars = Array.from({ length: many ? 620 : 150 }, () => {
      // Half of them gather along a slanted band: the Milky Way
      const band = many && rnd() < 0.6;
      const x = rnd();
      return { x, y: band ? 0.62 - x * 0.55 + (rnd() + rnd() + rnd() - 1.5) * 0.17 : rnd() * 0.75, s: rnd() ** 3, p: rnd() * 7, a: rnd() * 1.5, c: PANES[Math.floor(rnd() * 6)]! };
    });
    const draw = (t: number) => {
      raf = 0;
      if (seen && !calm) raf = requestAnimationFrame(draw);
      g.clearRect(0, 0, w, h);
      f.clearRect(0, 0, w, h);
      const box = scene.current!.getBoundingClientRect();
      const b = front.getBoundingClientRect();
      const [left, top] = [b.left - box.left, b.top - box.top];
      const ridge = top + b.height * RIDGE;
      for (const s of stars) {
        if (s.y * h > ridge) continue;
        const r = 1 + s.s * 4.2;
        g.save();
        g.translate(s.x * w, s.y * h);
        g.rotate(s.a);
        g.globalAlpha = (0.35 + 0.65 * s.s) * (0.7 + 0.3 * Math.sin(t / 900 + s.p * 9)) * (night ? 1 : 0.8);
        g.fillStyle = s.c;
        g.beginPath();
        g.moveTo(0, -r);
        g.lineTo(r * 0.72, 0);
        g.lineTo(0, r);
        g.lineTo(-r * 0.72, 0);
        g.fill();
        g.restore();
      }
      // A shooting star every eleven seconds
      const q = (t % 11000) / 900;
      if (!calm && q < 1) {
        const k = Math.floor(t / 11000);
        const [x, y] = [w * (0.35 + ((k * 0.37) % 0.5)) - q * w * 0.22, h * (0.08 + ((k * 0.23) % 0.2)) + q * h * 0.17];
        const tail = g.createLinearGradient(x, y, x + w * 0.1, y - h * 0.077);
        tail.addColorStop(0, night ? "#fff4d0" : "#a06be0");
        tail.addColorStop(1, "transparent");
        g.globalAlpha = Math.sin(q * Math.PI);
        g.strokeStyle = tail;
        g.lineWidth = 2.5;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + w * 0.1, y - h * 0.077);
        g.stroke();
        g.globalAlpha = 1;
      }
      // Smoke: scraps of tissue paper leaving the chimneys
      CHIMNEYS.forEach(([cx, cy], i) => {
        for (let j = 0; j < 7; j++) {
          const life = ((calm ? 3000 : t) / 7600 + j / 7 + i * 0.13) % 1;
          const x = left + b.width * cx + Math.sin(life * 5 + i * 2 + j) * 11 * life + life * life * 90;
          const y = top + b.height * cy - life * b.height * 0.3;
          f.save();
          f.translate(x, y);
          f.rotate(life * 2 + j);
          f.globalAlpha = Math.sin(life * Math.PI) * 0.3;
          f.fillStyle = night ? "#b9b4ff" : "#8d72bd";
          const r = 4 + life * 15;
          f.beginPath();
          for (let k = 0; k < 6; k++) f.lineTo(Math.cos(k * 1.047 + j) * r * (0.8 + ((k * j) % 3) * 0.14), Math.sin(k * 1.047 + j) * r * 0.8);
          f.fill();
          f.restore();
        }
      });
      // Someone is watching from behind a chimney
      const watch = (t % 14000) / 1000;
      if (!cats && watch > 4 && watch < 9.5) {
        const open = Math.min(1, (watch - 4) * 4, (9.5 - watch) * 4) * (watch > 6.4 && watch < 6.6 ? 0.1 : 1);
        const x = left + b.width * [0.262, 0.52, 0.795][Math.floor(t / 14000) % 3]!;
        const r = Math.max(3, b.width * 0.0026);
        f.fillStyle = night ? "#020308" : "#21163a";
        f.beginPath();
        f.moveTo(x - r * 6, ridge);
        f.lineTo(x - r * 5.4, ridge - r * 8);
        f.lineTo(x - r * 2, ridge - r * 5.6);
        f.lineTo(x + r * 2, ridge - r * 5.6);
        f.lineTo(x + r * 5.4, ridge - r * 8);
        f.lineTo(x + r * 6, ridge);
        f.fill();
        f.fillStyle = "#7fd4ff";
        for (const s of [-1, 1]) {
          f.beginPath();
          f.ellipse(x + s * r * 2.4, ridge - r * 2.6, r * 1.35, r * open, s * 0.2, 0, 7);
          f.fill();
        }
      }
      if (cats) {
        const size = Math.min(150, Math.max(74, w * 0.085));
        const span = w + size * 7;
        const x = calm ? w * 0.52 : ((t / 1000) * size * 0.42) % span - size * 2.2;
        drawCat(f, x, ridge, size, t / 1000, 0, night);
        drawCat(f, x - size * 1.75, ridge, size * 0.93, t / 1000 + 0.37, 1.7, night);
      }
    };
    const size = () => {
      [w, h] = [sky!.clientWidth, sky!.clientHeight];
      for (const [cv, c] of [[sky!, g], [life!, f]] as const) {
        [cv.width, cv.height] = [w * d, h * d];
        c.setTransform(d, 0, 0, d, 0, 0);
      }
      if (calm) draw(9000);
    };
    size();
    if (!calm) raf = requestAnimationFrame(draw);
    const watch = new IntersectionObserver(([e]) => {
      seen = e!.isIntersecting;
      if (seen && !calm) raf ||= requestAnimationFrame(draw);
    });
    watch.observe(sky!);
    addEventListener("resize", size);
    return () => {
      cancelAnimationFrame(raf);
      watch.disconnect();
      removeEventListener("resize", size);
    };
  }, [scene, many, cats, calm, theme]);
  return null;
}
