"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Close } from "@/components/icons";
import { CATS, find, hideAll, useFound, type CatId } from "@/lib/cats";
import { getPrefs } from "@/lib/prefs";
import { ring } from "@/lib/sound";
import { CatShape, type Pose } from "./shape";
import css from "./cats.module.css";

type Props = { id: CatId; pose: Pose; glass?: boolean; className?: string; style?: React.CSSProperties };

/** One cat hides on each page. Finding the nine of them brings them together on the roofs. */
export function HiddenCat({ id, pose, glass, className = "", style }: Props) {
  const found = useFound();
  const [say, setSay] = useState(0);
  const mine = CATS.find((c) => c.id === id)!;
  const known = found.includes(id);
  useEffect(() => {
    if (!say) return;
    const gone = setTimeout(() => setSay(0), say === CATS.length ? 14000 : 5000);
    return () => clearTimeout(gone);
  }, [say]);
  return (
    <>
      <button type="button" className={`${css.cat} ${className}`} data-pose={pose} data-glass={glass || undefined} data-known={known || undefined} style={{ "--c": mine.color, ...style } as React.CSSProperties}
        aria-label={known ? "Un chat, déjà trouvé" : "Un chat caché"}
        onClick={() => {
          setSay(find(id));
          if (getPrefs().sound) ring([mine.note, mine.note * 1.5], 0.5);
        }}>
        <CatShape pose={pose} />
      </button>
      {say > 0 && createPortal(
        <div role="status" className={css.say} style={{ "--c": mine.color } as React.CSSProperties}>
          <CatShape pose="tete" />
          {say === CATS.length ? <p>Le neuvième chat. <Link href="/les-toits">Ils vous attendent sur les toits</Link></p> : <p>{say === 1 ? "Un chat ! Il y en a huit autres, un par page." : `${say} chats sur ${CATS.length}.`}</p>}
          <button type="button" className="icon" aria-label="Fermer" title="Fermer" onClick={() => setSay(0)}><Close /></button>
        </div>, document.body)}
    </>
  );
}

/** In the footer, once a first cat has been found. */
export function CatCount() {
  const found = useFound();
  const [sure, setSure] = useState(false);
  if (!found.length) return null;
  const all = found.length === CATS.length;
  return (
    <p className={css.tally}>
      <span aria-hidden="true">{CATS.map((c) => <i key={c.id} data-on={found.includes(c.id) || undefined} style={{ "--c": c.color } as React.CSSProperties}><CatShape pose="tete" /></i>)}</span>
      {all ? <Link href="/les-toits">Les neuf chats sont sur les toits</Link> : <span>{found.length} {found.length > 1 ? "chats trouvés" : "chat trouvé"} sur {CATS.length}</span>}
      <button type="button" className={css.reset} onBlur={() => setSure(false)} onClick={() => { if (sure) hideAll(); setSure(!sure); }}>{sure ? "Oui, cacher à nouveau les chats" : "Réinitialiser"}</button>
    </p>
  );
}
