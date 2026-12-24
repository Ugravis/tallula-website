import Link from "next/link";
import { LEGAL, NAV } from "@/content/nav";
import { getSettings } from "@/server/settings";
import { version } from "../../package.json";
import css from "./footer.module.css";

export function Footer() {
  const s = getSettings();
  return (
    <footer className={css.footer}>
      <div className="wrap">
        <nav aria-label="Pages du site"><ul>{NAV.map((l) => <li key={l.href}><Link href={l.href}>{l.name}</Link></li>)}<li className="if-read"><Link href="/les-toits">Les toits</Link></li></ul></nav>
        <nav aria-label="Informations"><ul>
          {s.instagram && <li><a href={`https://www.instagram.com/${s.instagram}/`} rel="me noopener" target="_blank">Instagram<span className="sr"> (nouvel onglet)</span></a></li>}
          {LEGAL.map((l) => <li key={l.href}><Link href={l.href}>{l.name}</Link></li>)}
        </ul></nav>
        <p>
          <span><em>Tallula</em>, une nouvelle à lire en ligne. Tous droits réservés.</span>
          <span>Version {version}</span>
          {s.creditName && <span>Site imaginé et réalisé par {s.creditUrl ? <a href={s.creditUrl} rel="noopener" target="_blank">{s.creditName}<span className="sr"> (nouvel onglet)</span></a> : s.creditName}</span>}
        </p>
      </div>
    </footer>
  );
}
