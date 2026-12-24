"use client";
import { useId, useState } from "react";
import { createPortal } from "react-dom";
import { Dialog } from "@/components/dialog";
import { Field } from "@/components/field";
import { REASON_MAX, REASONS, type Reason } from "@/lib/report";
import { ApiError, post } from "./api";
import css from "./comments.module.css";

/** Asks why before anything is sent: the reason is shown to the moderators. */
export function Report({ id, name }: { id: number; name: string }) {
  const field = useId();
  const [open, setOpen] = useState<boolean | null>(null);
  const [reason, setReason] = useState<Reason | null>(null);
  const [detail, setDetail] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "sent">("idle");
  const [error, setError] = useState("");
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    setState("busy");
    setError("");
    try {
      await post(`/api/comments/${id}/report`, { reason, ...(reason === "autre" && { detail }) });
      setState("sent");
      setOpen(false);
    } catch (err) {
      setState("idle");
      setError(err instanceof ApiError ? err.message : "Quelque chose n’a pas marché. Réessayez dans un instant.");
    }
  };
  return (
    <>
      <button type="button" className={css.link} disabled={state === "sent"} onClick={() => setOpen(true)}>
        {state === "sent" ? "Signalé, merci" : "Signaler"}
      </button>
      <span role="status" className="sr">{state === "sent" && "Votre signalement est envoyé."}</span>
      {/* Out of the paper note, whose colours and tilt it would otherwise take */}
      {open !== null && createPortal(
        <Dialog open={open} onClose={() => setOpen(false)} title="Signaler ce message" kind="center">
          <form className={css.report} onSubmit={send}>
            <fieldset>
              <legend>Qu’est-ce qui ne va pas dans le mot de {name} ?</legend>
              {(Object.keys(REASONS) as Reason[]).map((r) => (
                <label key={r}><input type="radio" name="reason" value={r} required checked={reason === r} onChange={() => setReason(r)} />{REASONS[r]}</label>
              ))}
            </fieldset>
            {reason === "autre" && <Field><label htmlFor={field}>Votre raison</label><textarea id={field} value={detail} onChange={(e) => setDetail(e.target.value)} minLength={3} maxLength={REASON_MAX} required autoFocus /></Field>}
            <p className="note">Seule l’équipe du site lira votre signalement.</p>
            <div className={css.send}>
              <button className="btn full small" disabled={state === "busy" || !reason}>{state === "busy" ? "Envoi…" : "Envoyer le signalement"}</button>
              <button type="button" className="btn small" onClick={() => setOpen(false)}>Annuler</button>
            </div>
            <p role="alert" className="error">{error}</p>
          </form>
        </Dialog>, document.body)}
    </>
  );
}
