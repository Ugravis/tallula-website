"use client";
import { useRef, useState } from "react";
import { Bottle } from "@/components/bottle";
import { ApiError, post } from "@/features/comments/api";
import { blend, describe, FAMILIES, MAX_NOTES, NOTES, type NoteId, type Recipe } from "@/lib/perfume";
import { ring } from "@/lib/sound";
import { Flask } from "./flask";
import { Field } from "@/components/field";
import css from "./organ.module.css";

export type Kept = { id: number; name: string; notes: Recipe; at: number };
const MAX_DROPS = 3;
const chord = (r: Recipe) => NOTES.filter((n) => r[n.id]).map((n) => n.tone).sort((a, b) => a - b);

export function Organ({ kept: initial, open, wallTitle }: { kept: Kept[]; open: boolean; wallTitle: string }) {
  const [recipe, setRecipe] = useState<Recipe>({});
  const [name, setName] = useState("");
  const [kept, setKept] = useState(initial);
  const [say, setSay] = useState<{ text: string; bad?: boolean }>({ text: "" });
  const [busy, setBusy] = useState(false);
  const flask = useRef<{ drop: (color: string) => void }>(null);
  const used = Object.keys(recipe).length;
  const drops = Object.values(recipe).reduce((a, b) => a + b, 0);

  const pour = (id: NoteId, by: 1 | -1) => {
    const next = (recipe[id] ?? 0) + by;
    if (next > MAX_DROPS) return setSay({ text: "Trois gouttes suffisent, au-delà on ne sent plus que cela." });
    if (by > 0 && !recipe[id] && used >= MAX_NOTES) return setSay({ text: `Un parfum tient en ${MAX_NOTES} notes. Retirez-en une d’abord.` });
    const r = { ...recipe, [id]: next };
    if (!next) delete r[id];
    setRecipe(r);
    setSay({ text: "" });
    const note = NOTES.find((n) => n.id === id)!;
    if (by > 0) flask.current?.drop(note.color);
    ring([note.tone], by > 0 ? 1 : 0.4);
  };
  const keep = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { perfume, held } = await post<{ perfume: Kept; held: boolean }>("/api/parfums", { name, notes: recipe });
      ring(chord(recipe));
      if (!held) setKept([perfume, ...kept]);
      setSay({ text: held ? "Merci. Ce nom sera relu avant de rejoindre l’étagère." : `« ${perfume.name} » existe, et n’existera qu’une fois.` });
      setName("");
      if (!held) setRecipe({});
    } catch (err) {
      setSay({ text: err instanceof ApiError ? err.message : "Quelque chose n’a pas marché. Réessayez dans un instant.", bad: true });
    }
    setBusy(false);
  };

  return (
    <>
      <div className={`wrap ${css.bench}`}>
        <div className={css.tiers}>
          {(Object.keys(FAMILIES) as (keyof typeof FAMILIES)[]).map((f) => (
            <fieldset key={f} className={css.tier}>
              <legend>{FAMILIES[f]}</legend>
              <ul>
                {NOTES.filter((n) => n.family === f).map((n) => (
                  <li key={n.id} style={{ "--c": n.color } as React.CSSProperties} data-on={!!recipe[n.id] || undefined}>
                    <button type="button" className={css.key} onClick={() => pour(n.id, 1)} aria-label={`Verser une goutte : ${n.name}`}>
                      <Bottle id={n.id} /><span>{n.name}</span>
                    </button>
                    <span className={css.count}>
                      <span aria-hidden="true">{[1, 2, 3].map((k) => <i key={k} data-full={(recipe[n.id] ?? 0) >= k || undefined} />)}</span>
                      <span className="sr" aria-live="polite">{recipe[n.id] ? `${recipe[n.id]} sur 3` : ""}</span>
                      {recipe[n.id] && <button type="button" onClick={() => pour(n.id, -1)} aria-label={`Retirer une goutte : ${n.name}`}>−</button>}
                    </span>
                  </li>
                ))}
              </ul>
            </fieldset>
          ))}
        </div>
        <div className={css.result}>
          <Flask ref={flask} color={blend(recipe)} level={drops / (MAX_NOTES * 2.2)} />
          <p className={css.words} aria-live="polite">{describe(recipe) || "Le flacon est vide. Versez une première goutte."}</p>
          {drops > 0 && (
            <div className={css.acts}>
              <button type="button" className="btn small" onClick={() => ring(chord(recipe))}>Écouter l’accord</button>
              <button type="button" className="btn small" onClick={() => { setRecipe({}); setSay({ text: "" }); }}>Rincer</button>
            </div>
          )}
          {open && used >= 2 && (
            <form onSubmit={keep} className={css.name}>
              <Field><label htmlFor="parfum">Son nom</label><input id="parfum" value={name} onChange={(e) => setName(e.target.value)} minLength={2} maxLength={50} required autoComplete="off" /></Field>
              <button className="btn full small" disabled={busy}>Garder ce parfum</button>
            </form>
          )}
          <p role="status" className={say.bad ? "error" : "note"}>{say.text}</p>
        </div>
      </div>
      {kept.length > 0 && (
        <section className={`wrap ${css.wall}`}>
          <h2>{wallTitle}</h2>
          <ul>
            {kept.map((p) => (
              <li key={p.id} style={{ "--c": blend(p.notes) } as React.CSSProperties}>
                <button type="button" onClick={() => ring(chord(p.notes))} aria-label={`Écouter ${p.name}`}><i /></button>
                <div><b>{p.name}</b><span>{NOTES.filter((n) => p.notes[n.id]).map((n) => n.name.toLowerCase()).join(", ")}</span></div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
