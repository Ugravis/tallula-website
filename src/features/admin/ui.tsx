"use client";
import { useActionState, useState, useTransition } from "react";
import type { Result } from "@/app/admin/actions";
import css from "./admin.module.css";

export const Say = ({ result }: { result: Result | null }) => (
  <p role="status" className={result && !result.ok ? "error" : "note"}>{result?.message}</p>
);

type Action = (state: Result | null, form: FormData) => Promise<Result>;
/** A form tied to a server action, with its answer below the button. */
export function ActionForm({ action, submit, children, small }: { action: Action; submit: string; children: React.ReactNode; small?: boolean }) {
  const [result, run, busy] = useActionState(action, null);
  return (
    <form action={run} className={css.form}>
      {children}
      <div className={css.row}><button className={`btn full ${small ? "small" : ""}`} disabled={busy}>{submit}</button><Say result={result} /></div>
      {result?.link && <Copy text={result.link} />}
    </form>
  );
}
function Copy({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return (
    <div className={css.copy}>
      <input readOnly value={text} aria-label="Lien d’invitation" onFocus={(e) => e.target.select()} />
      <button type="button" className="btn small" onClick={() => navigator.clipboard.writeText(text).then(() => setDone(true), () => {})}>{done ? "Copié" : "Copier"}</button>
    </div>
  );
}
/** One click, or two when `confirm` says what is about to happen. */
export function ActionButton({ run, children, confirm, danger }: { run: () => Promise<Result>; children: string; confirm?: string; danger?: boolean }) {
  const [asking, setAsking] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [busy, start] = useTransition();
  const go = () => start(async () => {
    setAsking(false);
    setResult(await run());
  });
  if (asking) return <span className={css.ask} role="alertdialog" aria-label={confirm}><span>{confirm}</span><button type="button" className={`btn small ${css.danger}`} onClick={go} autoFocus>Oui</button><button type="button" className="btn small" onClick={() => setAsking(false)}>Non</button></span>;
  return <><button type="button" className={`btn small ${danger ? css.danger : ""}`} disabled={busy} onClick={() => (confirm ? setAsking(true) : go())}>{children}</button>{result && !result.ok && <Say result={result} />}</>;
}
