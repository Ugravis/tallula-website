"use client";
import { useRef } from "react";
import { HeartIcon } from "@/components/icons";
import { readerKey, setHeart, useHeart } from "@/lib/hearts";
import { post } from "./api";
import css from "./comments.module.css";

/** One heart per reader and per message, taken back by a second press. */
export function Heart({ id, name, hearts }: { id: number; name: string; hearts: number }) {
  const { given, count } = useHeart(id, hearts);
  const busy = useRef(false);
  const press = async () => {
    if (busy.current) return;
    busy.current = true;
    // Shown at once, put back if the site refuses
    setHeart(id, !given, Math.max(0, count + (given ? -1 : 1)));
    try {
      const answer = await post<{ hearts: number }>(`/api/comments/${id}/heart`, { reader: readerKey(), on: !given });
      setHeart(id, !given, answer.hearts);
    } catch {
      setHeart(id, given, count);
    } finally {
      busy.current = false;
    }
  };
  return (
    <button type="button" className={css.heart} aria-pressed={given} title={given ? "Reprendre votre cœur" : "Envoyer un cœur"} onClick={press}>
      <HeartIcon /><span className="sr">Cœur pour le mot de {name}, </span>{count > 0 ? <span>{count}</span> : <span className="sr">0</span>}
    </button>
  );
}
