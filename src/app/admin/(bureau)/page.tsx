import Link from "next/link";
import { LEGAL, NAV } from "@/content/nav";
import css from "@/features/admin/admin.module.css";
import { Bars, Columns, Line } from "@/features/admin/charts";
import { number } from "@/lib/format";
import { dashboard } from "@/server/audience";
import { requireUser } from "@/server/session";

export const metadata = { title: "Fréquentation" };
const PERIODS = [[7, "7 jours"], [30, "30 jours"], [90, "3 mois"], [365, "1 an"]] as const;
const NAMES = new Map<string, string>([["/", "Accueil"], ["/les-toits", "Les toits"], ...[...NAV, ...LEGAL].map((l) => [l.href, l.name] as [string, string])]);

const short = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
const long = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
const minutes = (s: number) => (s < 60 ? `${Math.round(s)} s` : `${Math.floor(s / 60)} min`);
const versus = (now: number, before: number) => (!before ? "Rien à comparer avant" : now === before ? "Stable" : `${now > before ? "+" : "−"}${number(Math.abs(Math.round(((now - before) / before) * 100)))} % sur la période précédente`);

export default async function Page({ searchParams }: { searchParams: Promise<{ jours?: string }> }) {
  await requireUser();
  const wanted = Number((await searchParams).jours);
  const days = PERIODS.find(([d]) => d === wanted)?.[0] ?? 30;
  const d = dashboard(days);
  const share = d.now.started ? d.now.finished / d.now.started : 0;
  const tiles = [
    ["Visiteurs", number(d.now.visitors), versus(d.now.visitors, d.previous.visitors)],
    ["Pages vues", number(d.now.views), versus(d.now.views, d.previous.views)],
    ["Lectures commencées", number(d.now.started), versus(d.now.started, d.previous.started)],
    ["Lectures terminées", number(d.now.finished), d.now.started ? `${Math.round(share * 100)} % de celles commencées` : "Aucune lecture commencée"],
    ["Temps de lecture moyen", d.now.seconds ? minutes(d.now.seconds) : "0 min", "Par séance de plus de 30 secondes"],
  ];
  return (
    <>
      <div className={css.top}>
        <h1>Fréquentation</h1>
        <nav className={css.tabs} aria-label="Période">{PERIODS.map(([n, label]) => <Link key={n} href={`/admin?jours=${n}`} aria-current={n === days ? "page" : undefined}>{label}</Link>)}</nav>
      </div>
      <dl className={css.tiles}>{tiles.map(([k, v, more]) => <div key={k}><dt>{k}</dt><dd>{v}</dd><dd>{more}</dd></div>)}</dl>
      <Line wide title="Visiteurs par jour" unit="visiteurs" points={d.series.map((p) => ({ label: short(p.day), value: p.visitors, tip: long(p.day) }))} />
      <div className={css.pair}>
        <Line title="Jusqu’où le récit est lu" unit="des lectures" percent points={d.retention.map((p) => ({ label: `${p.at} %`, value: p.share, tip: p.at ? `Arrivées à ${p.at} % du texte` : "Commencées" }))} />
        <Columns title="Heures de visite" unit="pages vues" points={d.hours.map((n, h) => ({ label: `${h} h`, value: n, tip: `Entre ${h} h et ${h + 1} h` }))} />
      </div>
      <div className={`${css.pair} ${css.three}`}>
        <Bars title="Pages" unit="Visiteurs" rows={d.pages.map((r) => ({ ...r, label: NAMES.get(r.label) ?? r.label }))} />
        <Bars title="Provenance" unit="Visiteurs" rows={d.sources} />
        <Bars title="Appareils" unit="Visiteurs" rows={d.devices} />
      </div>
      <p className={css.hint}>Mesure sans cookie. Un visiteur compte une fois par jour. Vos propres visites ne sont pas comptées quand vous êtes connecté.</p>
    </>
  );
}
