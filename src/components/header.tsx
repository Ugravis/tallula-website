"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { NAV } from "@/content/nav";
import { usePrefs } from "@/lib/prefs";
import { switchTheme } from "@/lib/switch-theme";
import { useReading } from "@/lib/reading";
import { setMood, toggleSound, useSound } from "@/lib/sound";
import { Comfort } from "./comfort";
import { Dialog } from "./dialog";
import { Letters, Night, SoundOff, SoundOn, Sun } from "./icons";
import css from "./header.module.css";

export function Header({ moon }: { moon: React.ReactNode }) {
  const path = usePathname();
  const { theme } = usePrefs();
  const { done } = useReading();
  const playing = useSound();
  const [menu, setMenu] = useState(false);
  const [comfort, setComfort] = useState(false);
  useEffect(() => {
    if (path !== "/recit") setMood(path === "/les-toits" ? "toits" : "site");
  }, [path]);
  const links = done ? [...NAV, { href: "/les-toits", name: "Les toits", hint: "Certaines nuits" }] : NAV;

  return (
    <header className={css.bar} data-reading={path === "/recit" || undefined}>
      <Link href="/" className={css.brand} aria-label="Tallula, accueil">{moon}<span>Tallula</span></Link>
      <nav aria-label="Accès rapides" className={css.quick}>
        {NAV.slice(0, 4).map((l) => <Link key={l.href} href={l.href} aria-current={path === l.href ? "page" : undefined}>{l.name}</Link>)}
      </nav>
      <div className={css.tools}>
        <button type="button" className="icon" aria-pressed={playing} aria-label="Ambiance sonore" title="Ambiance sonore" onClick={() => void toggleSound()}>{playing ? <SoundOn /> : <SoundOff />}</button>
        <button type="button" className="icon" aria-label={theme === "nuit" ? "Passer au thème clair" : "Passer au thème sombre"} title={theme === "nuit" ? "Aube" : "Nuit sans lune"} onClick={(e) => switchTheme(theme === "nuit" ? "aube" : "nuit", e.currentTarget)}>{theme === "nuit" ? <Sun /> : <Night />}</button>
        <button type="button" className="icon" aria-label="Confort de lecture" title="Confort de lecture" aria-haspopup="dialog" onClick={() => setComfort(true)}><Letters /></button>
        <button type="button" className={css.menu} aria-haspopup="dialog" onClick={() => setMenu(true)}>Menu</button>
      </div>
      <Comfort open={comfort} onClose={() => setComfort(false)} />
      <Dialog open={menu} onClose={() => setMenu(false)} title="Menu" kind="full">
        <nav aria-label="Menu principal" className={css.pages}>
          <ul>
            {links.map((l, i) => (
              <li key={l.href} style={{ "--i": i } as React.CSSProperties}><Link href={l.href} aria-current={path === l.href ? "page" : undefined} onClick={() => setMenu(false)}><b>{l.name}</b><span>{l.hint}</span></Link></li>
            ))}
          </ul>
        </nav>
      </Dialog>
    </header>
  );
}
