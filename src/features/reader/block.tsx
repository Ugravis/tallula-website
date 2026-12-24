"use client";
import { memo } from "react";
import { pieces, typeset, type Mark, type Piece } from "@/lib/passage";
import type { Block as BlockData } from "@/lib/story";
import css from "./reader.module.css";

type Props = { block: BlockData; first: boolean; marks?: Mark[]; traces?: { count: number; keys: string[] }; onOpen: (keys: string[]) => void; onWhole?: (id: string, text: string) => void };

/** One paragraph. The text inside `data-block` holds exactly the characters comments are counted on. */
export const Block = memo(function Block({ block, first, marks = [], traces, onOpen, onWhole }: Props) {
  const list = pieces(block.text, marks);
  const speech = block.text.startsWith("—");
  return (
    <div className={css.line}>
      <p id={`p-${block.id}`} data-block={block.id} data-kind={block.kind} className={`${css[block.kind]} ${first && !speech && block.kind === "prose" ? css.first : ""}`}>
        {list.map((p) => <Part key={p.start} piece={p} onOpen={onOpen} />)}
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

function Part({ piece: { text, italic, keys }, onOpen }: { piece: Piece; onOpen: (keys: string[]) => void }) {
  const body = italic ? <em>{typeset(text)}</em> : typeset(text);
  if (!keys.length) return body;
  const go = () => getSelection()?.isCollapsed !== false && onOpen(keys);
  return <mark className={css.mark} data-depth={Math.min(3, keys.length)} role="button" tabIndex={0} aria-haspopup="dialog" onClick={go} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onOpen(keys))}>{body}</mark>;
}
