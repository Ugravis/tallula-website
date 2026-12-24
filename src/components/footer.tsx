import Link from "next/link";
import { COLUMNS, LEGAL, NAV } from "@/content/nav";
import { getSettings } from "@/server/settings";
import { portraitUrl } from "@/server/portrait";
import { version } from "../../package.json";
import { CatCount } from "@/features/cats/hidden-cat";
import { Instagram } from "./icons";
import { Portrait } from "./portrait";
import { Themed } from "./themed";
import css from "./footer.module.css";

export function Footer() {
  const s = getSettings();
  const portrait = portraitUrl();
  return (
    <footer className={css.footer}>
      <div className={css.roofs} aria-hidden="true"><Themed name="toits-devant" alt="" sizes="max(100vw, 60rem)" widths={[1200, 2400, 3600]} ratio={[8, 3]} /></div>
      <div className={`wrap ${css.top}`}>
        <Link href="/" className={css.brand}>
          <img src="/icon.svg" alt="" width={72} height={72} loading="lazy" />
          <span><b>Tallula</b>Une nouvelle à lire en ligne</span>
        </Link>
        {COLUMNS.map((c) => (
          <nav key={c.title} aria-labelledby={`pied-${c.title}`} className={css.links}>
            <h2 id={`pied-${c.title}`}>{c.title}</h2>
            <ul>
              {c.links.map((href) => <li key={href}><Link href={href}>{NAV.find((l) => l.href === href)!.name}</Link></li>)}
              {c.title === "Explorer" && <li className="if-read"><Link href="/les-toits">Les toits</Link></li>}
            </ul>
          </nav>
        ))}
        <div className={css.author}>
          <Link href="/autrice">{portrait && <Portrait src={portrait} alt="" />}<b>L’autrice</b></Link>
          {s.instagram && <a className={css.insta} href={`https://www.instagram.com/${s.instagram}/`} rel="me noopener" target="_blank"><Instagram />@{s.instagram}<span className="sr"> sur Instagram (nouvel onglet)</span></a>}
        </div>
      </div>
      <div className="wrap"><CatCount /></div>
      <div className={`wrap ${css.low}`}>
        <nav aria-label="Informations"><ul>{LEGAL.map((l) => <li key={l.href}><Link href={l.href}>{l.name}</Link></li>)}</ul></nav>
        <p>
          <span>Tous droits réservés</span>
          {s.creditName && <span>Site imaginé et réalisé par {s.creditUrl ? <a href={s.creditUrl} rel="noopener" target="_blank">{s.creditName}<span className="sr"> (nouvel onglet)</span></a> : s.creditName}</span>}
          <span>Version {version}</span>
        </p>
      </div>
    </footer>
  );
}
