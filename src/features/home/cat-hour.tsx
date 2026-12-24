"use client";
import { useHour, useParam } from "@/lib/browser";
import css from "./home.module.css";

/** Between midnight and four, by the reader's own clock. `?heure=chat` shows it at any time. */
export function CatHour({ title, children }: { title: string; children: React.ReactNode }) {
  const hour = useHour();
  const asked = useParam("heure") === "chat";
  if (!asked && (hour < 0 || hour >= 4)) return null;
  return (
    <section className={css.hour} aria-labelledby="heure-du-chat">
      <div className="wrap">
        <svg viewBox="0 0 80 40" aria-hidden="true"><path d="M8 20Q21 6 34 18Q24 32 12 28Z" /><path d="M72 20Q59 6 46 18Q56 32 68 28Z" /><ellipse cx="22" cy="20" rx="2.4" ry="8" /><ellipse cx="58" cy="20" rx="2.4" ry="8" /></svg>
        <h2 id="heure-du-chat">{title}</h2>
        <div className="prose">{children}</div>
      </div>
    </section>
  );
}
