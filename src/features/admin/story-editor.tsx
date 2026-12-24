"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { writeStory, type Result } from "@/app/admin/actions";
import { load, store } from "@/lib/prefs";
import { VOICES, type Voice } from "@/lib/story";
import { number } from "@/lib/format";
import css from "./admin.module.css";
import { Say } from "./ui";

export type EditScene = { id: string; voice: Voice; body: string };
type Draft = { version: number; scenes: EditScene[] };
const KEY = "tallula-brouillon";
const NONE: Draft = { version: -1, scenes: [] };
const same = (a: EditScene[], b: EditScene[]) => a.length === b.length && a.every((s, i) => s.voice === b[i]!.voice && s.body === b[i]!.body);
const words = (s: string) => s.match(/[\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*/gu)?.length ?? 0;
const toSource = (scenes: EditScene[]) => scenes.filter((s) => s.body.trim()).map((s) => `@${s.voice}\n\n${s.body.trim()}`).join("\n\n---\n\n");

export function StoryEditor({ version: initialVersion, scenes: initial }: { version: number; scenes: EditScene[] }) {
  const router = useRouter();
  const [saved, setSaved] = useState({ version: initialVersion, scenes: initial });
  const [scenes, setScenes] = useState(initial);
  const [note, setNote] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, start] = useTransition();
  const dirty = !same(scenes, saved.scenes);

  // What was typed survives a closed tab, on this device only
  useEffect(() => {
    const found = load<Draft>(KEY, NONE);
    if (found.scenes.length && !same(found.scenes, initial)) queueMicrotask(() => setDraft(found));
  }, [initial]);
  useEffect(() => {
    if (!dirty) return;
    const t = setTimeout(() => store(KEY, { version: saved.version, scenes }), 600);
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener("beforeunload", warn);
    return () => {
      clearTimeout(t);
      removeEventListener("beforeunload", warn);
    };
  }, [dirty, scenes, saved.version]);

  const save = () => start(async () => {
    const r = await writeStory(toSource(scenes), saved.version, note);
    setResult(r);
    if (!r.ok) return;
    setSaved({ version: r.version!, scenes });
    setNote("");
    store(KEY, NONE);
    router.refresh();
  });
  const latest = useRef(save);
  useEffect(() => {
    latest.current = save;
  });
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "s") {
        e.preventDefault();
        latest.current();
      }
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, []);

  const change = (i: number, patch: Partial<EditScene>) => setScenes(scenes.map((s, k) => (k === i ? { ...s, ...patch } : s)));
  const move = (i: number, by: number) => {
    const next = [...scenes];
    [next[i], next[i + by]] = [next[i + by]!, next[i]!];
    setScenes(next);
  };
  const insert = (i: number) => {
    const id = crypto.randomUUID();
    setScenes([...scenes.slice(0, i + 1), { id, voice: scenes[i]?.voice ?? "nuit", body: "" }, ...scenes.slice(i + 1)]);
    requestAnimationFrame(() => document.getElementById(`texte-${id}`)?.focus());
  };

  return (
    <div className={css.editor}>
      <nav className={css.toc} aria-label="Scènes">{scenes.map((s, i) => <a key={s.id} href={`#scene-${s.id}`}>{i + 1}. {VOICES[s.voice].name}, {number(words(s.body))} mots</a>)}</nav>
      <div className={css.scenes}>
        {draft && (
          <div className={css.found} role="status">
            <span>Un brouillon non enregistré a été retrouvé sur cet appareil{draft.version !== saved.version && ", écrit sur une version plus ancienne du récit"}.</span>
            <button type="button" className="btn small full" onClick={() => { setScenes(draft.scenes); setDraft(null); }}>Le reprendre</button>
            <button type="button" className="btn small" onClick={() => { store(KEY, NONE); setDraft(null); }}>L’oublier</button>
          </div>
        )}
        {scenes.map((s, i) => (
          <section key={s.id} id={`scene-${s.id}`} className={css.scene} aria-label={`Scène ${i + 1}`}>
            <header>
              <b>Scène {i + 1}</b>
              <select aria-label={`Voix de la scène ${i + 1}`} value={s.voice} onChange={(e) => change(i, { voice: e.target.value as Voice })}>
                {Object.entries(VOICES).map(([k, v]) => <option key={k} value={k}>{v.name} ({v.note})</option>)}
              </select>
              <div className={css.tools}>
                <button type="button" disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Monter la scène ${i + 1}`}>Monter</button>
                <button type="button" disabled={i === scenes.length - 1} onClick={() => move(i, 1)} aria-label={`Descendre la scène ${i + 1}`}>Descendre</button>
                <button type="button" onClick={() => insert(i)} aria-label={`Ajouter une scène après la scène ${i + 1}`}>Ajouter après</button>
                <button type="button" onClick={() => setScenes(scenes.filter((_, k) => k !== i))} aria-label={`Retirer la scène ${i + 1}`}>Retirer</button>
              </div>
            </header>
            <textarea id={`texte-${s.id}`} aria-label={`Texte de la scène ${i + 1}`} value={s.body} spellCheck lang="fr" onChange={(e) => change(i, { body: e.target.value })} />
          </section>
        ))}
        {!scenes.length && <button type="button" className="btn" onClick={() => insert(-1)}>Écrire la première scène</button>}
        <div className={css.save}>
          <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="Ce qui change, pour s’y retrouver (facultatif)" aria-label="Note de version" />
          <button type="button" className="btn full" disabled={busy || !dirty} onClick={save}>Enregistrer et publier</button>
          {dirty && <button type="button" className="btn" disabled={busy} onClick={() => { setScenes(saved.scenes); store(KEY, NONE); }}>Annuler</button>}
          <Say result={dirty && result?.ok ? null : result} />
        </div>
      </div>
    </div>
  );
}
