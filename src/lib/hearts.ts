"use client";
import { useSyncExternalStore } from "react";
import { load, store } from "./prefs";

/** The hearts given from this device, and the counts the site answered since the page was opened. */
type Kept = { reader: string; given: number[] };
const KEY = "tallula-coeurs";
const listeners = new Set<() => void>();
const counts = new Map<number, number>();
let kept: Kept | null = null;

function getKept(): Kept {
  if (kept) return kept;
  const k = load<Kept>(KEY, { reader: "", given: [] });
  // getRandomValues, unlike randomUUID, also works on a page served without https
  const reader = typeof k.reader === "string" && k.reader ? k.reader : Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
  return (kept = { reader, given: Array.isArray(k.given) ? k.given : [] });
}
export const readerKey = () => getKept().reader;

export function setHeart(id: number, on: boolean, count: number): void {
  const { reader, given } = getKept();
  kept = { reader, given: on ? [...new Set([...given, id])] : given.filter((g) => g !== id) };
  counts.set(id, count);
  store(KEY, kept);
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => (listeners.add(l), () => void listeners.delete(l));
export function useHeart(id: number, initial: number): { given: boolean; count: number } {
  const given = useSyncExternalStore(subscribe, () => getKept().given.includes(id), () => false);
  const count = useSyncExternalStore(subscribe, () => counts.get(id) ?? initial, () => initial);
  return { given, count };
}
