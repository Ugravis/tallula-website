"use client";
import { memo } from "react";
import { pieces, typeset, type Mark, type Piece } from "@/lib/passage";
import { cues, perceived, smells, type Span } from "@/lib/senses";
import { plainText, type Block as BlockData, type Voice } from "@/lib/story";
import css from "./reader.module.css";

type Props = { block: BlockData; voice: Voice; first: boolean; marks?: Mark[]; traces?: { count: number; keys: string[] }; onOpen: (keys: string[]) => void; onWhole?: (id: string, text: string) => void };

/** One paragraph. The text inside `data-block` holds exactly the characters comments are counted on. */
export const Block = memo(function Block({ block, voice, first, marks = [], traces, onOpen, onWhole }: Props) {
  const list = pieces(block.text, marks);
  const plain = plainText(block.text);
  const speech = block.text.startsWith("—");
  const lit = voice === "chatte" ? perceived(plain) : [];
  const colors = smells(plain);
  return (
    <div className={css.line}>
      {colors.length > 0 && <Wisp colors={colors} />}
      <p id={`p-${block.id}`} data-block={block.id} data-kind={block.kind} data-cues={cues(plain).join(" ") || undefined} className={`${css[block.kind]} ${first && !speech && block.kind === "prose" ? css.first : ""}`}>
        {list.map((p) => <Part key={p.start} piece={p} lit={lit} onOpen={onOpen} />)}
      </p>
      {traces && (
        <button type="button" className={css.count} onClick={() => onOpen(traces.keys)}>
          <span aria-hidden="true">{traces.count}</span><span className="sr">{traces.count > 1 ? `${traces.count} traces` : "Une trace"} sur ce paragraphe</span>
        </button>
      )}
      {onWhole && <button type="button" className={css.whole} onClick={() => onWhole(block.id, block.text)}><span aria-hidden="true">+</span><span className="sr">Commenter ce paragraphe : {block.text.slice(0, 40)}…</span></button>}
    </div>
  );
});

function Part({ piece: { text, italic, keys, start }, lit, onOpen }: { piece: Piece; lit: Span[]; onOpen: (keys: string[]) => void }) {
  const words = light(text, start, lit);
  const body = italic ? <em>{words}</em> : words;
  if (!keys.length) return body;
  const go = () => getSelection()?.isCollapsed !== false && onOpen(keys);
  return <mark className={css.mark} data-depth={Math.min(3, keys.length)} role="button" tabIndex={0} aria-haspopup="dialog" onClick={go} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onOpen(keys))}>{body}</mark>;
}

/** Wraps what the cat perceives, without touching a character. */
function light(text: string, from: number, lit: Span[]): React.ReactNode {
  const out: React.ReactNode[] = [];
  let at = 0;
  for (const s of lit) {
    const [a, b] = [Math.max(0, s.start - from), Math.min(text.length, s.end - from)];
    if (b <= a) continue;
    out.push(typeset(text.slice(at, a)), <span key={a} className={css.lit}>{typeset(text.slice(a, b))}</span>);
    at = b;
  }
  return out.length ? [...out, typeset(text.slice(at))] : typeset(text);
}

/** A smell crosses the margin when its paragraph is being read. */
const TRAILS = ["M70 420C10 330 118 280 62 196S14 86 84 0", "M46 420C96 340 6 270 66 186S108 80 40 0", "M92 420C60 350 100 290 44 220S70 90 104 0"];
const Wisp = ({ colors }: { colors: string[] }) => (
  <svg className={css.wisp} data-wisp viewBox="0 0 128 420" preserveAspectRatio="none" aria-hidden="true">
    {TRAILS.map((d, i) => <path key={d} d={d} stroke={colors[i % colors.length]} style={{ animationDelay: `${i * 0.7}s` }} />)}
  </svg>
);
