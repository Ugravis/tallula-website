"use client";
import { useEffect, useId, useRef, useState } from "react";
import { ApiError, post, type Comment } from "./api";
import { Field } from "@/components/field";
import css from "./comments.module.css";

type Props = {
  passage?: { blockId: string; start: number; end: number };
  parentId?: number;
  label?: string;
  submit?: string;
  autoFocus?: boolean;
  onSent: (c: Comment) => void;
};
const NAME = "tallula-pseudo";

/** Pseudo and message, nothing else. Used under a passage, in a thread and in the guest book. */
export function CommentForm({ passage, parentId, label = "Votre message", submit = "Publier", autoFocus, onSent }: Props) {
  const id = useId();
  const born = useRef(0);
  const form = useRef<HTMLFormElement>(null);
  const [name, setName] = useState("");
  const [body, setBody] = useState("");
  const [state, setState] = useState<{ kind: "idle" | "busy" | "sent" | "held" | "error"; text?: string }>({ kind: "idle" });
  useEffect(() => {
    // On a slow connection someone may have started writing before this code arrived: keep their words, and their time
    const [early, words] = [form.current!.querySelector("input")!.value, form.current!.querySelector("textarea")!.value];
    born.current = early || words ? 0 : performance.now();
     
    setName(early || (localStorage.getItem(NAME) ?? ""));
    if (words) setBody(words);
  }, []);

  const send = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const site = String(new FormData(e.currentTarget).get("site") ?? "");
    setState({ kind: "busy" });
    try {
      const { comment, held } = await post<{ comment: Comment; held: boolean }>("/api/comments", { name, body, parentId, passage, site, elapsed: performance.now() - born.current });
      localStorage.setItem(NAME, name);
      setBody("");
      setState({ kind: held ? "held" : "sent" });
      if (!held) onSent(comment);
    } catch (err) {
      setState({ kind: "error", text: err instanceof ApiError ? err.message : "Quelque chose n’a pas marché. Réessayez dans un instant." });
    }
  };
  return (
    <form ref={form} className={css.form} onSubmit={send}>
      <Field><label htmlFor={`${id}n`}>Pseudo</label><input id={`${id}n`} value={name} onChange={(e) => setName(e.target.value)} maxLength={40} required autoComplete="nickname" /></Field>
      <Field><label htmlFor={`${id}b`}>{label}</label><textarea id={`${id}b`} value={body} onChange={(e) => setBody(e.target.value)} minLength={2} maxLength={1500} required autoFocus={autoFocus} aria-describedby={`${id}c`} /></Field>
      <div className={css.trap} aria-hidden="true"><label>Ne pas remplir<input name="site" tabIndex={-1} autoComplete="off" /></label></div>
      <div className={css.send}>
        <button className="btn full small" disabled={state.kind === "busy"}>{state.kind === "busy" ? "Envoi…" : submit}</button>
        <span id={`${id}c`} className="note">{body.length > 1200 ? `Encore ${1500 - body.length} caractères` : "Visible par tous, tout de suite."}</span>
      </div>
      <p role="status" className={state.kind === "error" ? "error" : "note"}>
        {state.kind === "sent" && "Votre message est publié."}
        {state.kind === "held" && "Merci. Votre message sera relu avant d’apparaître."}
        {state.text}
      </p>
    </form>
  );
}
