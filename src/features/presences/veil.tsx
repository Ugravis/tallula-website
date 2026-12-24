"use client";
import { createContext, use, useEffect, useState } from "react";
import { useReading } from "@/lib/reading";
import css from "./presences.module.css";

const Veils = createContext<Record<string, string>>({});

export function VeilProvider({ children }: { children: React.ReactNode }) {
  const { done } = useReading();
  const [texts, setTexts] = useState<Record<string, string>>({});
  useEffect(() => {
    if (done) fetch("/api/voiles").then((r) => r.json()).then(setTexts, () => {});
  }, [done]);
  return <Veils value={texts}>{children}</Veils>;
}
export function Veil({ id, closed }: { id: string; closed: string }) {
  const text = use(Veils)[id];
  const { done } = useReading();
  if (text) return <p className={css.lifted}>{text}</p>;
  return done ? null : <p className={css.veiled}>{closed}</p>;
}
