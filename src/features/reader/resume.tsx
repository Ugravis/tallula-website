"use client";
import { useReading } from "@/lib/reading";

/** Offers to go back to the paragraph where the reader stopped, as it was when the page opened. */
export function Resume() {
  const { block, pct, done } = useReading();
  if (!block || pct < 2) return <a className="btn full" href="#scene-1">Commencer</a>;
  if (done && pct > 95) return <a className="btn full" href="#scene-1">Relire</a>;
  return <span style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: ".75rem" }}><a className="btn full" href={`#p-${block}`}>Reprendre à {Math.round(pct)} %</a><a className="btn" href="#scene-1">Depuis le début</a></span>;
}
