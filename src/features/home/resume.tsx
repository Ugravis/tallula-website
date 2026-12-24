"use client";
import Link from "next/link";
import { useReading } from "@/lib/reading";

/** Opens the story, or takes it back where the reader stopped. */
export function Resume({ label }: { label: string }) {
  const { block, pct, done } = useReading();
  const back = block && pct > 2 && !done;
  return <Link className="btn full" href={back ? `/recit#p-${block}` : "/recit"}>{back ? `Reprendre à ${Math.round(pct)} %` : label}</Link>;
}
