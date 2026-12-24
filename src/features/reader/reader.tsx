"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Dialog } from "@/components/dialog";
import { SoundSwitch } from "@/components/sound";
import { List, Thread as ThreadIcon } from "@/components/icons";
import { MoonShape } from "@/components/moon";
import type { Comment, Thread } from "@/features/comments/api";
import { CommentForm } from "@/features/comments/form";
import { CommentList } from "@/features/comments/thread";
import type { Mark } from "@/lib/passage";
import { setPrefs, usePrefs } from "@/lib/prefs";
import { saveReading } from "@/lib/reading";
import { HiddenCat } from "@/features/cats/hidden-cat";
import { plainText, VOICES, type Story, type Voice } from "@/lib/story";
import { Block } from "./block";
import { Sky } from "./sky";
import { useProgress } from "./use-progress";
import { useSelection, type Selected } from "./use-selection";
import css from "./reader.module.css";

type Props = { story: Story; minutes: number; commentsOpen: boolean; intro: React.ReactNode; end: React.ReactNode; after: React.ReactNode };
const keyOf = (t: Pick<Thread, "blockId" | "start" | "end">) => `${t.blockId}:${t.start}:${t.end}`;

export function Reader({ story, minutes, commentsOpen, intro, end, after }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const { traces } = usePrefs();
  const { pct, voice, scene } = useProgress(root);
  const [threads, setThreads] = useState<Thread[]>([]);
  const [open, setOpen] = useState<{ keys: string[]; draft?: Selected } | null>(null);
  const [toc, setToc] = useState(false);
  const [all, setAll] = useState(false);
  const { selected, clear } = useSelection(root, commentsOpen);

  // The count is always shown; the marks only when the reader asks for them
  useEffect(() => {
    const stop = new AbortController();
    fetch("/api/comments", { signal: stop.signal }).then((r) => (r.ok ? r.json() : [])).then((t: Thread[]) => setThreads(t)).catch(() => {});
    return () => stop.abort();
  }, []);
  useEffect(() => {
    if (pct >= 99) saveReading({ done: true });
  }, [pct]);

  const marks = useMemo(() => {
    const m = new Map<string, Mark[]>();
    if (traces) for (const t of threads) m.set(t.blockId, [...(m.get(t.blockId) ?? []), { start: t.start, end: t.end, key: keyOf(t) }]);
    return m;
  }, [threads, traces]);

  const add = useCallback((place: Omit<Thread, "comments">, c: Comment) => {
    setThreads((all) => (all.some((t) => keyOf(t) === keyOf(place)) ? all.map((t) => (keyOf(t) === keyOf(place) ? { ...t, comments: [...t.comments, c] } : t)) : [...all, { ...place, comments: [c] }]));
    setPrefs({ traces: true });
  }, []);
  const openMarks = useCallback((keys: string[]) => setOpen({ keys }), []);
  const comment = useCallback((s: Selected) => {
    setOpen({ keys: [], draft: s });
    clear();
  }, [clear]);
  const whole = useCallback((blockId: string, text: string) => comment({ blockId, start: 0, end: plainText(text).length, quote: plainText(text), x: 0, y: 0 }), [comment]);

  const perBlock = useMemo(() => {
    const m = new Map<string, { count: number; keys: string[] }>();
    for (const t of threads) {
      const b = m.get(t.blockId) ?? { count: 0, keys: [] };
      m.set(t.blockId, { count: b.count + t.comments.length, keys: [...b.keys, keyOf(t)] });
    }
    return m;
  }, [threads]);
  const inScene = (i: number) => story[i]!.blocks.reduce((n, b) => n + (perBlock.get(b.id)?.count ?? 0), 0);
  const count = threads.reduce((n, t) => n + t.comments.length, 0);
  const left = Math.ceil(minutes * (1 - pct / 100));
  const shown = open ? threads.filter((t) => open.keys.includes(keyOf(t))) : [];

  return (
    <div className={css.reader} data-voice={voice}>
      <Sky voice={voice} />
      {intro}
      <div ref={root} className={css.text} onCopy={shorten}>
        {story.map((s, i) => (
          <section key={s.id} id={`scene-${i + 1}`} data-voice={s.voice} data-scene={i} className={css.scene} aria-label={`Scène ${i + 1}, ${VOICES[s.voice].name}`}>
            <p className={css.voice} aria-hidden="true"><MoonShape phase={((i + 1) / story.length) * 0.5} size={26} /><span>{VOICES[s.voice].name}</span></p>
            {i === Math.floor(story.length / 2) && <HiddenCat id="recit" pose="dort" className={css.cat} />}
            {s.blocks.map((b, j) => (
              <Block key={b.id} block={b} voice={s.voice} first={j === 0} marks={marks.get(b.id)} traces={perBlock.get(b.id)} onOpen={openMarks} onWhole={traces && commentsOpen ? whole : undefined} />
            ))}
          </section>
        ))}
      </div>
      {end}

      {selected && (
        <button type="button" className={`btn full small ${css.pick}`} style={{ "--px": `${selected.x}px`, "--py": `${selected.y}px` } as React.CSSProperties} onPointerDown={(e) => e.preventDefault()} onClick={() => comment(selected)}>
          Commenter ce passage
        </button>
      )}

      <div className={css.dock} role="group" aria-label="Lecture">
        <span className={css.progress} role="progressbar" aria-label="Progression" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)} aria-valuetext={`${Math.round(pct)} %, ${VOICES[voice].name}`}>
          <MoonShape phase={0.02 + (pct / 100) * 0.48} size={24} />
          <span>{pct >= 99 ? "Terminé" : pct < 1 ? `${minutes} min` : `encore ${left} min`}</span>
        </span>
        <button type="button" className={css.traces} aria-pressed={traces} onClick={() => setPrefs({ traces: !traces })}>
          <ThreadIcon /><span>Traces<i> des lecteurs</i>{count > 0 && ` (${count})`}</span>
        </button>
        <SoundSwitch />
        <button type="button" className="icon" aria-label="Aller à une scène" title="Aller à une scène" aria-haspopup="dialog" onClick={() => setToc(true)}><List /></button>
      </div>

      {after}

      <Dialog open={toc} onClose={() => setToc(false)} title="Aller à une scène">
        {count > 0 && <button type="button" className="btn small" onClick={() => { setToc(false); setAll(true); }}>Lire toutes les traces ({count})</button>}
        <ol className={css.toc}>
          {story.map((s, i) => (
            <li key={s.id}><Link href={`#scene-${i + 1}`} aria-current={scene === i ? "true" : undefined} onClick={() => setToc(false)}><MoonShape phase={((i + 1) / story.length) * 0.5} size={20} /><span>Scène {i + 1}</span><span>{VOICES[s.voice].name}</span>{inScene(i) > 0 && <b>{inScene(i)}<span className="sr"> {inScene(i) > 1 ? "traces" : "trace"}</span></b>}</Link></li>
          ))}
        </ol>
      </Dialog>

      <Dialog open={all} onClose={() => setAll(false)} title={`Toutes les traces (${count})`}>
        <div className={css.all}>
          {story.map((s, i) => inScene(i) > 0 && (
            <section key={s.id}>
              <h3><MoonShape phase={((i + 1) / story.length) * 0.5} size={24} />Scène {i + 1}, {VOICES[s.voice].name}</h3>
              {s.blocks.flatMap((b) => threads.filter((t) => t.blockId === b.id).sort((x, y) => x.start - y.start)).map((t) => (
                <article key={keyOf(t)} className={css.thread}>
                  <Quote text={t.quote} />
                  <CommentList comments={t.comments} onAdd={(c) => add(t, c)} />
                  <Link className={css.where} href={`#p-${t.blockId}`} onClick={() => setAll(false)}>Relire ce passage dans le récit</Link>
                </article>
              ))}
            </section>
          ))}
        </div>
      </Dialog>

      <Dialog open={open !== null} onClose={() => setOpen(null)} title={open?.draft ? "Commenter ce passage" : "Traces des lecteurs"}>
        {open?.draft && (
          <>
            <Quote text={open.draft.quote} />
            <CommentForm passage={open.draft} label="Ce que ce passage vous fait" autoFocus onSent={(c) => { add(open.draft!, c); setOpen({ keys: [keyOf(open.draft!)] }); }} />
          </>
        )}
        {shown.map((t) => (
          <section key={keyOf(t)} className={css.thread}>
            <Quote text={t.quote} />
            <CommentList comments={t.comments} onAdd={(c) => add(t, c)} />
            {commentsOpen && <details><summary>Ajouter un message</summary><CommentForm passage={t} onSent={(c) => add(t, c)} /></details>}
          </section>
        ))}
        {!open?.draft && count > 0 && <button type="button" className="btn small" onClick={() => { setOpen(null); setAll(true); }}>Lire toutes les traces ({count})</button>}
      </Dialog>
    </div>
  );
}

const Quote = ({ text }: { text: string }) => <blockquote className={css.quote}>{text.length > 320 ? `${text.slice(0, 320).trimEnd()}…` : text}</blockquote>;

/** A short quotation leaves with its source; the whole story does not leave at all. */
function shorten(e: React.ClipboardEvent) {
  const text = getSelection()?.toString() ?? "";
  if (text.length < 80) return;
  e.preventDefault();
  e.clipboardData.setData("text/plain", `« ${text.slice(0, 400).trim()}${text.length > 400 ? "…" : ""} »\nTallula, ${location.origin}/recit`);
}
export type { Voice };
