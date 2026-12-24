"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { leave } from "@/app/admin/actions";
import { usePrefs } from "@/lib/prefs";
import { switchTheme } from "@/lib/switch-theme";
import css from "./admin.module.css";

const LINKS = [["/admin", "Fréquentation"], ["/admin/recit", "Récit"], ["/admin/textes/accueil", "Textes"], ["/admin/moderation", "Modération"], ["/admin/reglages", "Réglages"]] as const;

export function AdminNav({ attention, name }: { attention: number; name: string }) {
  const path = usePathname();
  const { theme } = usePrefs();
  const here = (href: string) => (href === "/admin" ? path === href : path.startsWith(href.replace("/accueil", "")));
  return (
    <header className={css.bar}>
      <Link href="/admin" className={css.brand}>Tallula</Link>
      <nav aria-label="Administration">
        {LINKS.map(([href, label]) => (
          <Link key={href} href={href} aria-current={here(href) ? "page" : undefined}>{label}{href.endsWith("moderation") && attention > 0 && <b>{attention}<span className="sr"> à regarder</span></b>}</Link>
        ))}
      </nav>
      <div className={css.end}>
        <Link href="/">Voir le site</Link>
        <button type="button" onClick={(e) => switchTheme(theme === "nuit" ? "aube" : "nuit", e.currentTarget)}>{theme === "nuit" ? "Thème clair" : "Thème sombre"}</button>
        <form action={leave}><button title={name}>Se déconnecter</button></form>
      </div>
    </header>
  );
}
