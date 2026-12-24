"use client";
import { useEffect, useState } from "react";
import { send } from "@/components/trace";
import { getReading, saveReading } from "@/lib/reading";
import { setMood } from "@/lib/sound";
import type { Cue } from "@/lib/senses";
import type { Voice } from "@/lib/story";

/** Follows the reading: share of the text passed, who is speaking, and where to come back. */
export function useProgress(root: React.RefObject<HTMLElement | null>) {
  const [state, setState] = useState<{ pct: number; voice: Voice; scene: number }>({ pct: 0, voice: "elle", scene: -1 });

  useEffect(() => {
    const el = root.current!;
    const scenes = [...el.querySelectorAll<HTMLElement>("[data-scene]")];
    const blocks = [...el.querySelectorAll<HTMLElement>("[data-block]")];
    const id = Array.from(crypto.getRandomValues(new Uint8Array(12)), (n) => (n % 36).toString(36)).join("");
    let furthest = 0;
    let seconds = 0;
    let told = "";
    let raf = 0;
    let moved = performance.now();
    let saved = getReading().block;

    const measure = () => {
      raf = 0;
      const box = el.getBoundingClientRect();
      const line = innerHeight * 0.45;
      const pct = Math.min(100, Math.max(0, ((innerHeight * 0.9 - box.top) / box.height) * 100 - (box.top > line ? 100 : 0)));
      const scene = scenes.findLastIndex((s) => s.getBoundingClientRect().top < line);
      const voice = (scenes[Math.max(0, scene)]?.dataset.voice ?? "elle") as Voice;
      setState((s) => (Math.abs(s.pct - pct) < 0.4 && s.scene === scene && pct < 99 ? s : { pct, voice, scene }));
      const here = lastAbove(blocks, line);
      const heard = scene < 0 ? "" : [blocks[here], blocks[here - 1]].map((b) => b?.dataset.cues ?? "").join(" ").trim();
      setMood(scene < 0 ? "site" : voice, heard ? (heard.split(" ") as Cue[]) : []);
      furthest = Math.max(furthest, pct);
      if (scene >= 0) {
        const block = blocks[lastAbove(blocks, 120)]?.dataset.block ?? "";
        if (block && block !== saved) saveReading({ block: (saved = block), pct });
      }
    };
    const onScroll = () => {
      moved = performance.now();
      raf ||= requestAnimationFrame(measure);
    };
    const tell = () => {
      const now = `${Math.round(furthest)}:${seconds}`;
      if (furthest < 2 || now === told) return;
      told = now;
      send({ type: "read", id, furthest: Math.round(furthest * 10) / 10, seconds });
    };
    // Time counts while the page is visible and something moved in the last two minutes
    const clock = setInterval(() => {
      if (!document.hidden && performance.now() - moved < 12e4) seconds += 5;
      if (seconds % 30 === 0) tell();
    }, 5000);
    const onHide = () => document.hidden && tell();
    measure();
    // A smell drifts by once each time its paragraph comes under the eyes
    const air = new IntersectionObserver((list) => list.forEach((e) => e.target.toggleAttribute("data-on", e.isIntersecting)), { rootMargin: "-38% 0px -38% 0px" });
    el.querySelectorAll("[data-wisp]").forEach((w) => air.observe(w));
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll, { passive: true });
    document.addEventListener("visibilitychange", onHide);
    return () => {
      tell();
      air.disconnect();
      clearInterval(clock);
      cancelAnimationFrame(raf);
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, [root]);
  return state;
}

/** Binary search: a hundred paragraphs, a handful of measures. */
function lastAbove(blocks: HTMLElement[], y: number): number {
  let [lo, hi] = [0, blocks.length - 1];
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (blocks[mid]!.getBoundingClientRect().top <= y) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}
