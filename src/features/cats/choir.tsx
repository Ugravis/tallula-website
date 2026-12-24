"use client";
import { useCallback, useEffect, useState } from "react";
import { CATS } from "@/lib/cats";
import { getPrefs, usePrefs } from "@/lib/prefs";
import { ring } from "@/lib/sound";
import { CatShape } from "./shape";
import css from "./cats.module.css";

/** The nine cats on the ridge. They sing one after the other when they arrive, then when they are touched or played with the keys 1 to 9. */
export function Choir({ style }: { style: React.CSSProperties }) {
  const [singing, setSinging] = useState<Record<number, number>>({});
  const { calm } = usePrefs();
  const sing = useCallback((i: number) => {
    setSinging((s) => ({ ...s, [i]: (s[i] ?? 0) + 1 }));
    if (getPrefs().sound) ring([CATS[i]!.note, CATS[i]!.note / 2], 0.6);
  }, []);
  // By place on the keyboard, not by character: on a French one the top row gives & é " without Shift
  useEffect(() => {
    const play = (e: KeyboardEvent) => {
      const n = /^(?:Digit|Numpad)([1-9])$/.exec(e.code)?.[1];
      if (!n || e.repeat || e.ctrlKey || e.metaKey || e.altKey || (e.target instanceof Element && e.target.closest("input, textarea, select, [contenteditable]"))) return;
      e.preventDefault();
      sing(+n - 1);
    };
    addEventListener("keydown", play);
    return () => removeEventListener("keydown", play);
  }, [sing]);
  useEffect(() => {
    if (calm) return;
    const turns = CATS.map((_, i) => setTimeout(() => setSinging((s) => ({ ...s, [i]: 1 })), 900 + i * 260));
    return () => turns.forEach(clearTimeout);
  }, [calm]);
  return (
    <ul className={css.choir} style={style} aria-label="Les neuf chats">
      {CATS.map((c, i) => (
        <li key={c.id}>
          <button type="button" aria-keyshortcuts={`${i + 1}`} style={{ "--c": c.color } as React.CSSProperties} aria-label={`Faire chanter le chat trouvé sur la page « ${c.page} »`} onClick={() => sing(i)}>
            <span key={singing[i] ?? 0} data-sing={singing[i] || undefined}><CatShape pose="assis" /></span>
          </button>
        </li>
      ))}
    </ul>
  );
}
