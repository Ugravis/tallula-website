"use client";
import { useCallback, useEffect, useState } from "react";
import { tighten } from "@/lib/passage";

export type Selected = { blockId: string; start: number; end: number; quote: string; x: number; y: number };

/** Turns what the reader selects into a passage of one paragraph (the first one, when several are selected). */
export function useSelection(root: React.RefObject<HTMLElement | null>, enabled: boolean) {
  const [selected, setSelected] = useState<Selected | null>(null);
  const clear = useCallback(() => {
    getSelection()?.removeAllRanges();
    setSelected(null);
  }, []);
  useEffect(() => {
    if (!enabled) return;
    let timer = 0;
    const read = () => {
      const sel = getSelection();
      const range = sel?.rangeCount && !sel.isCollapsed ? sel.getRangeAt(0) : null;
      setSelected(range && root.current?.contains(range.commonAncestorContainer) ? passageOf(root.current, range) : null);
    };
    const later = () => {
      clearTimeout(timer);
      timer = window.setTimeout(read, 220);
    };
    document.addEventListener("selectionchange", later);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("selectionchange", later);
    };
  }, [root, enabled]);
  return { selected, clear };
}

function passageOf(root: HTMLElement, range: Range): Selected | null {
  const block = [...root.querySelectorAll<HTMLElement>("[data-block]")].find((b) => range.intersectsNode(b) && overlap(b, range) > 0);
  if (!block) return null;
  const text = block.textContent ?? "";
  const before = document.createRange();
  before.selectNodeContents(block);
  let from = 0;
  if (block.contains(range.startContainer)) {
    before.setEnd(range.startContainer, range.startOffset);
    from = before.toString().length;
  }
  const [start, end] = tighten(text, from, from + overlap(block, range));
  if (end - start < 2) return null;
  const rects = range.getClientRects();
  const box = rects[0] ?? range.getBoundingClientRect();
  return { blockId: block.dataset.block!, start, end, quote: text.slice(start, end), x: Math.min(innerWidth - 230, Math.max(12, box.left)), y: Math.max(70, box.top) };
}

function overlap(block: HTMLElement, range: Range): number {
  const r = document.createRange();
  r.selectNodeContents(block);
  if (block.contains(range.startContainer)) r.setStart(range.startContainer, range.startOffset);
  if (block.contains(range.endContainer)) r.setEnd(range.endContainer, range.endOffset);
  return r.toString().length;
}
