"use client";
import { useState, useTransition } from "react";
import { pastOf, writeTexts, type Result } from "@/app/admin/actions";
import type { PageKey } from "@/content/texts";
import { dayTime } from "@/lib/format";
import type { TextField } from "@/server/texts";
import css from "./admin.module.css";
import { Say } from "./ui";

type Past = Awaited<ReturnType<typeof pastOf>>;

export function TextsEditor({ page, fields }: { page: PageKey; fields: TextField[] }) {
  const [values, setValues] = useState(() => Object.fromEntries(fields.map((f) => [f.key, f.value])));
  const [result, setResult] = useState<Result | null>(null);
  const [past, setPast] = useState<{ key: string; list: Past } | null>(null);
  const [busy, start] = useTransition();
  const dirty = fields.some((f) => values[f.key] !== f.value);
  const put = (key: string, v: string) => { setValues({ ...values, [key]: v }); setResult(null); };
  return (
    <form className={css.fields} onSubmit={(e) => { e.preventDefault(); start(async () => {
      const r = await writeTexts(page, values);
      setResult(r);
      if (r.ok) setValues(Object.fromEntries(Object.entries(values).map(([k, v]) => [k, v.replace(/\r\n?/g, "\n").trim()])));
    }); }}>
      {fields.map((f) => (
        <div key={f.key} className="field">
          <label htmlFor={f.key}>{f.label}</label>
          <textarea id={f.key} value={values[f.key]} rows={1} spellCheck lang="fr" onChange={(e) => put(f.key, e.target.value)} />
          <div className={css.under}>
            {f.past > 0 && <button type="button" className={css.quiet} aria-expanded={past?.key === f.key} onClick={() => (past?.key === f.key ? setPast(null) : start(async () => setPast({ key: f.key, list: await pastOf(page, f.key) })))}>Versions précédentes ({f.past})</button>}
            {values[f.key] !== f.initial && <button type="button" className={css.quiet} onClick={() => put(f.key, f.initial)}>{f.initial ? "Remettre le texte d’origine" : "Vider"}</button>}
          </div>
          {past?.key === f.key && (
            <ul className={css.past}>
              {past.list.map((p) => <li key={p.id}><span className={css.hint}>Remplacé le {dayTime(p.created_at)} par {p.author}</span><p>{p.value || "(vide)"}</p><button type="button" className={css.quiet} style={{ justifySelf: "start" }} onClick={() => { put(f.key, p.value); setPast(null); }}>Reprendre ce texte</button></li>)}
            </ul>
          )}
        </div>
      ))}
      <div className={css.save}><button className="btn full" disabled={busy || !dirty}>Enregistrer et publier</button><Say result={result} /></div>
    </form>
  );
}
