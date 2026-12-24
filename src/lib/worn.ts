"use client";
import { useSyncExternalStore } from "react";
import type { Recipe } from "./perfume";
import { store } from "./prefs";

/** The perfume the reader wears: the music of the site follows it from page to page. */
export type Worn = { name: string; notes: Recipe };
const KEY = "tallula-parfum";
let current: Worn | null | undefined;
const listeners = new Set<() => void>();

export function getWorn(): Worn | null {
  if (current === undefined) {
    try {
      const w = JSON.parse(localStorage.getItem(KEY) ?? "null") as Worn | null;
      current = w && typeof w.name === "string" && w.notes && typeof w.notes === "object" ? w : null;
    } catch {
      current = null;
    }
  }
  return current;
}
export function wear(w: Worn | null): void {
  current = w;
  store(KEY, w);
  listeners.forEach((l) => l());
}
export const onWorn = (l: () => void) => (listeners.add(l), () => void listeners.delete(l));
export const useWorn = () => useSyncExternalStore(onWorn, getWorn, () => null);
