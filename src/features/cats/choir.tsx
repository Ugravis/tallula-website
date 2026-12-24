"use client";
import { useEffect, useState } from "react";
import { CATS } from "@/lib/cats";
import { getPrefs, usePrefs } from "@/lib/prefs";
import { ring } from "@/lib/sound";
import { CatShape } from "./shape";
import css from "./cats.module.css";

/** The nine cats on the ridge. They sing one after the other when they arrive, then when they are touched. */
export function Choir({ style }: { style: React.CSSProperties }) {
  const [singing, setSinging] = useState<Record<number, number>>({});
  const { calm } = usePrefs();
  const sing = (i: number) => {
    setSinging((s) => ({ ...s, [i]: (s[i] ?? 0) + 1 }));
    if (getPrefs().sound) ring([CATS[i]!.note, CATS[i]!.note / 2], 0.6);
  };
  useEffect(() => {
    if (calm) return;
    const turns = CATS.map((_, i) => setTimeout(() => setSinging((s) => ({ ...s, [i]: 1 })), 900 + i * 260));
    return () => turns.forEach(clearTimeout);
  }, [calm]);
  return (
    <ul className={css.choir} style={style} aria-label="Les neuf chats">
      {CATS.map((c, i) => (
        <li key={c.id}>
          <button type="button" key={singing[i] ?? 0} data-sing={singing[i] || undefined} style={{ "--c": c.color } as React.CSSProperties} aria-label={`Faire chanter le chat trouvé sur la page « ${c.page} »`} onClick={() => sing(i)}>
            <CatShape pose="assis" />
          </button>
        </li>
      ))}
    </ul>
  );
}
