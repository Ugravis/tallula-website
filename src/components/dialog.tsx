"use client";
import { useEffect, useRef } from "react";
import { Close } from "./icons";
import css from "./dialog.module.css";

type Props = { open: boolean; onClose: () => void; title: string; kind?: "side" | "center" | "full"; children: React.ReactNode };

/** Native modal: the browser handles focus, Escape and the inert background. */
export function Dialog({ open, onClose, title, kind = "side", children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} className={`${css.dialog} ${css[kind]}`} aria-label={title} onClose={onClose} onClick={(e) => e.target === ref.current && ref.current.close()}>
      <div className={css.body}>
        <header className={css.top}>
          <h2>{title}</h2>
          <button type="button" className="icon" aria-label="Fermer" onClick={() => ref.current!.close()}><Close /></button>
        </header>
        {open && children}
      </div>
    </dialog>
  );
}
