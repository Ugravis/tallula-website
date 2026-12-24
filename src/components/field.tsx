"use client";
import { useId, useRef, useState } from "react";

type Control = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
function explain(c: Control): string {
  const v = c.validity;
  if (v.valueMissing) return "Ce champ est à remplir.";
  if (v.tooShort) return `Il faut au moins ${(c as HTMLInputElement).minLength} caractères.`;
  if (v.rangeUnderflow || v.rangeOverflow) return `Choisissez un nombre entre ${(c as HTMLInputElement).min} et ${(c as HTMLInputElement).max}.`;
  if (v.typeMismatch) return "Écrivez une adresse complète, qui commence par https://.";
  return "Cette valeur ne convient pas.";
}

/** Label and control. The browser still checks the value, but the message is ours and sits under the field. */
export function Field({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const id = useId();
  const control = useRef<Control | null>(null);
  const [problem, setProblem] = useState("");
  const mark = (c: Control, text: string) => {
    control.current = c;
    setProblem(text);
    if (text) c.setAttribute("aria-invalid", "true");
    else c.removeAttribute("aria-invalid");
  };
  return (
    <div
      className={`field ${className}`}
      onInvalidCapture={(e) => {
        const c = e.target as Control;
        e.preventDefault();
        mark(c, explain(c));
        if (c.form?.querySelector("input:invalid, textarea:invalid, select:invalid") === c) c.focus();
      }}
      onInputCapture={(e) => problem && (e.target as Control).validity.valid && mark(e.target as Control, "")}
    >
      {children}
      <p id={id} role="alert" className="slip" data-open={problem !== "" || undefined}><span>{problem}</span></p>
    </div>
  );
}
