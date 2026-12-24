"use client";
import { useEffect, useRef, useState } from "react";
import { Close } from "./icons";
import css from "./dialog.module.css";

type Props = { open: boolean; onClose: () => void; title: string; kind?: "side" | "center" | "full"; children: React.ReactNode };

/** Native modal: the browser handles focus, Escape and the inert background. */
export function Dialog({ open, onClose, title, kind = "side", children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  // The content stays while the dialog fades away, then leaves
  const [kept, setKept] = useState<{ title: string; children: React.ReactNode } | null>(null);
  if (open && (!kept || kept.children !== children || kept.title !== title)) setKept({ title, children });
  useEffect(() => {
    if (open) return;
    const gone = setTimeout(() => setKept(null), 500);
    return () => clearTimeout(gone);
  }, [open]);
  useEffect(() => {
    const d = ref.current!;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    // A dialog opened from this one reports its own closing up to here: only ours counts
    <dialog ref={ref} className={`${css.dialog} ${css[kind]}`} aria-label={kept?.title ?? title} onClose={(e) => e.target === ref.current && onClose()} onClick={(e) => e.target === ref.current && ref.current.close()}>
      <div className={css.body}>
        <header className={css.top}>
          <h2>{kept?.title ?? title}</h2>
          <button type="button" className="icon" aria-label="Fermer" onClick={() => ref.current!.close()}><Close /></button>
        </header>
        {kept?.children}
      </div>
    </dialog>
  );
}
