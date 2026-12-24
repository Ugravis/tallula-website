"use client";
import { useRef, useState } from "react";
import { number } from "@/lib/format";
import css from "./charts.module.css";

type Point = { label: string; value: number; tip: string };
const PAD = { l: 44, r: 14, t: 14, b: 28 };

/** Highest gridline: 1, 2 or 5 times a power of ten above the data. */
export function ceiling(max: number): number {
  if (max <= 4) return 4;
  const p = 10 ** Math.floor(Math.log10(max));
  return [1, 2, 4, 5, 10].map((k) => k * p).find((v) => v >= max)!;
}

/** One series over an ordered axis. Arrow keys move the reading line as the pointer does. */
export function Line({ title, points, percent, unit, wide }: { title: string; points: Point[]; percent?: boolean; unit: string; wide?: boolean }) {
  const [W, H] = wide ? [1240, 260] : [600, 220];
  const [at, setAt] = useState<number | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const top = percent ? 1 : ceiling(Math.max(...points.map((p) => p.value)));
  const x = (i: number) => PAD.l + (i / Math.max(1, points.length - 1)) * (W - PAD.l - PAD.r);
  const y = (v: number) => H - PAD.b - (v / top) * (H - PAD.t - PAD.b);
  const path = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(p.value).toFixed(1)}`).join("");
  const show = (v: number) => (percent ? `${Math.round(v * 100)} %` : number(v));
  const every = Math.max(1, Math.ceil((points.length - 1) / 6));
  const move = (e: React.PointerEvent) => {
    const r = svg.current!.getBoundingClientRect();
    const k = (((e.clientX - r.left) / r.width) * W - PAD.l) / (W - PAD.l - PAD.r);
    setAt(Math.max(0, Math.min(points.length - 1, Math.round(k * (points.length - 1)))));
  };
  const key = (e: React.KeyboardEvent) => {
    const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!by) return;
    e.preventDefault();
    setAt(Math.max(0, Math.min(points.length - 1, (at ?? points.length - 1) + by)));
  };
  const on = at === null ? null : points[at];
  return (
    <figure className={css.figure}>
      <figcaption>{title}</figcaption>
      <div className={css.plot}>
        <svg ref={svg} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${title}. Les valeurs sont dans le tableau.`} tabIndex={0} onPointerMove={move} onPointerLeave={() => setAt(null)} onKeyDown={key} onBlur={() => setAt(null)}>
          {[0, 0.5, 1].map((k) => <g key={k}><line x1={PAD.l} x2={W - PAD.r} y1={y(k * top)} y2={y(k * top)} className={css.grid} /><text x={PAD.l - 8} y={y(k * top) + 4} textAnchor="end">{show(k * top)}</text></g>)}
          {points.map((p, i) => (i % every === 0) && <text key={i} x={x(i)} y={H - 8} textAnchor={i === 0 ? "start" : i === points.length - 1 ? "end" : "middle"}>{p.label}</text>)}
          <path d={`${path}L${x(points.length - 1)} ${y(0)}L${x(0)} ${y(0)}Z`} className={css.area} />
          <path d={path} className={css.line} />
          {on && <><line x1={x(at!)} x2={x(at!)} y1={PAD.t} y2={y(0)} className={css.cross} /><circle cx={x(at!)} cy={y(on.value)} r="5" className={css.dot} /></>}
        </svg>
        {on && <div className={css.tip} style={{ left: `${(x(at!) / W) * 100}%`, translate: at! > points.length / 2 ? "calc(-100% - 12px)" : "12px" }} aria-live="polite"><b>{show(on.value)}</b> {unit}<br />{on.tip}</div>}
      </div>
      <Table title={title} unit={unit} rows={points.map((p) => [p.tip, show(p.value)])} />
    </figure>
  );
}
export function Columns({ title, points, unit }: { title: string; points: Point[]; unit: string }) {
  const [at, setAt] = useState<number | null>(null);
  const top = ceiling(Math.max(...points.map((p) => p.value)));
  return (
    <figure className={css.figure}>
      <figcaption>{title}</figcaption>
      <div className={css.columns} onPointerLeave={() => setAt(null)}>
        {points.map((p, i) => <div key={p.label} onPointerEnter={() => setAt(i)}><i style={{ height: `${(p.value / top) * 100}%` }} data-on={at === i || undefined} />{i % 6 === 0 && <span>{p.label}</span>}</div>)}
        {at !== null && <div className={css.tip} style={{ left: `${((at + 0.5) / points.length) * 100}%`, translate: at > points.length / 2 ? "calc(-100% - 12px)" : "12px" }}><b>{number(points[at]!.value)}</b> {unit}<br />{points[at]!.tip}</div>}
      </div>
      <Table title={title} unit={unit} rows={points.map((p) => [p.tip, number(p.value)])} />
    </figure>
  );
}
/** Ranked bars carry their own values, so they are their own table. */
export function Bars({ title, rows, unit }: { title: string; rows: { label: string; n: number }[]; unit: string }) {
  const max = Math.max(1, ...rows.map((r) => r.n));
  return (
    <figure className={css.figure}>
      <figcaption>{title}</figcaption>
      {rows.length ? (
        <table className={css.bars}>
          <thead className="sr"><tr><th>{title}</th><th>{unit}</th></tr></thead>
          <tbody>{rows.map((r) => <tr key={r.label}><th scope="row">{r.label}<i style={{ width: `${(r.n / max) * 100}%` }} /></th><td>{number(r.n)}</td></tr>)}</tbody>
        </table>
      ) : <p className="note">Rien sur cette période.</p>}
    </figure>
  );
}
function Table({ title, unit, rows }: { title: string; unit: string; rows: [string, string][] }) {
  return (
    <details className={css.table}>
      <summary>Voir le tableau</summary>
      <div tabIndex={0} role="region" aria-label={`Tableau : ${title}`}><table><thead><tr><th>Moment</th><th>{unit}</th></tr></thead><tbody>{rows.map(([a, b]) => <tr key={a}><th scope="row">{a}</th><td>{b}</td></tr>)}</tbody></table></div>
    </details>
  );
}
