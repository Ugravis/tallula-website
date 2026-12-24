"use client";
import { useRef, useState } from "react";
import { HiddenCat } from "@/features/cats/hidden-cat";
import { Dialog } from "@/components/dialog";
import { Bottle } from "@/components/bottle";
import { ApiError, post } from "@/features/comments/api";
import { Themed } from "@/components/themed";
import { VIEW } from "@/features/presences/view";
import { blend, describe, FAMILIES, inkOn, judge, MAX_NOTES, NOTES, type Judge, type NoteId, type Recipe } from "@/lib/perfume";
import { ring, setSound } from "@/lib/sound";
import { useWorn, wear, type Worn } from "@/lib/worn";
import { Flask } from "./flask";
import { PaneMaker } from "./pane-maker";
import { Field } from "@/components/field";
import css from "./organ.module.css";

export type Kept = { id: number; name: string; notes: Recipe; at: number; pinned: boolean };
export type Opinions = Record<Judge, { nom: string; leger: string; fort: string }>;
const MAX_DROPS = 3;
const chord = (r: Recipe) => NOTES.filter((n) => r[n.id]).map((n) => n.tone).sort((a, b) => a - b);

export function Organ({ kept: initial, open, wallTitle, opinions, sign }: { sign: string; kept: Kept[]; open: boolean; wallTitle: string; opinions: Opinions }) {
  const [recipe, setRecipe] = useState<Recipe>({});
  const [name, setName] = useState("");
  const [kept, setKept] = useState(initial);
  const [say, setSay] = useState<{ text: string; bad?: boolean }>({ text: "" });
  const [busy, setBusy] = useState(false);
  const [pane, setPane] = useState(false);
  const worn = useWorn();
  const flask = useRef<{ drop: (color: string) => void }>(null);
  const used = Object.keys(recipe).length;
  const drops = Object.values(recipe).reduce((a, b) => a + b, 0);

  const color = blend(recipe);
  const verdict = judge(recipe);
  const same = (r: Recipe) => !!worn && NOTES.every((n) => worn.notes[n.id] === r[n.id]);
  // Wearing a perfume is asking to hear it: the sound comes back on
  const dress = (w: Worn) => {
    if (same(w.notes)) return wear(null);
    wear(w);
    setSound(true);
  };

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
      if (!held) setKept([...kept.filter((k) => k.pinned), perfume, ...kept.filter((k) => !k.pinned)]);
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
              {f === "fond" && <HiddenCat id="orgue" pose="guet" className={css.cat} />}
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
        <div className={css.result} style={{ "--c": color, "--on": inkOn(color) } as React.CSSProperties} data-empty={!drops || undefined}>
          <Flask ref={flask} color={color} level={drops / (MAX_NOTES * 2.2)} />
          <p className={css.words} aria-live="polite">{describe(recipe) || "Le flacon est vide. Versez une première goutte."}</p>
          <div className={css.acts}>
            <button type="button" className="btn small" disabled={!drops} onClick={() => ring(chord(recipe))}>Écouter l’accord</button>
            <button type="button" className="btn small" disabled={!drops} onClick={() => { setRecipe({}); setSay({ text: "" }); }}>Rincer</button>
          </div>
          <div className={css.verdict} aria-live="polite">
            {verdict ? (
              <figure key={`${verdict.who}${verdict.strong}`}>
                <Themed name={VIEW[verdict.who][0]} alt="" sizes="5rem" />
                <blockquote>{opinions[verdict.who][verdict.strong ? "fort" : "leger"]}</blockquote>
                <figcaption>{opinions[verdict.who].nom}</figcaption>
              </figure>
            ) : <p>Avec deux notes, quelqu’un du récit viendra donner son avis.</p>}
          </div>
          <button type="button" className={`btn ${css.wear}`} disabled={used < 2} aria-pressed={used >= 2 && same(recipe)} onClick={() => dress({ name: name.trim() || "votre parfum", notes: recipe })}>{used >= 2 && same(recipe) ? "Rendre sa musique au site" : "Accorder la musique du site"}</button>
          <button type="button" className="btn" disabled={used < 2} aria-haspopup="dialog" onClick={() => setPane(true)}>En faire un vitrail</button>
          {open && (
            <form onSubmit={keep} className={css.name}>
              <Field><label htmlFor="parfum">Son nom</label><input id="parfum" value={name} onChange={(e) => setName(e.target.value)} minLength={2} maxLength={50} required disabled={used < 2} autoComplete="off" /></Field>
              <button className={`btn small ${css.keep}`} disabled={busy || used < 2}>Garder ce parfum</button>
            </form>
          )}
          <p role="status" className={`${css.say} ${say.bad ? "error" : "note"}`}>{say.text}</p>
        </div>
      </div>
      <Dialog open={pane} onClose={() => setPane(false)} title="Votre vitrail" kind="center">
        <PaneMaker recipe={recipe} name={name.trim()} sign={sign} phrases={[{ label: "Son odeur", text: describe(recipe) }, ...(verdict ? [{ label: opinions[verdict.who].nom, text: opinions[verdict.who][verdict.strong ? "fort" : "leger"] }] : [])]} />
      </Dialog>
      {kept.length > 0 && (
        <section className={`wrap ${css.wall}`}>
          <h2>{wallTitle}</h2>
          <ul>
            {kept.map((p) => (
              <li key={p.id} data-pinned={p.pinned || undefined} style={{ "--c": blend(p.notes) } as React.CSSProperties}>
                <button type="button" onClick={() => ring(chord(p.notes))} aria-label={`Écouter ${p.name}`}><i /></button>
                <div><b>{p.name}</b><span>{NOTES.filter((n) => p.notes[n.id]).map((n) => n.name.toLowerCase()).join(", ")}</span>
                  {p.pinned && <em>Coup de cœur de l’autrice</em>}
                  <button type="button" className={css.link} aria-pressed={same(p.notes)} onClick={() => dress({ name: p.name, notes: p.notes })}>{same(p.notes) ? "Rendre sa musique au site" : "Accorder la musique"}<span className="sr"> : {p.name}</span></button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
