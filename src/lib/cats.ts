"use client";
import { useSyncExternalStore } from "react";
import { load, store } from "./prefs";

/** Nine lives, nine cats, one page each. `note` is what each of them sings once they are together. */
export const CATS = [
  { id: "accueil", page: "l’accueil", color: "#ffd36e", note: 293.66 },
  { id: "recit", page: "le récit", color: "#f0a0c8", note: 349.23 },
  { id: "personnages", page: "les personnages", color: "#b9a4ff", note: 392 },
  { id: "cabinet", page: "le cabinet", color: "#8fb6ff", note: 440 },
  { id: "orgue", page: "l’orgue à parfums", color: "#9fe0f0", note: 523.25 },
  { id: "quartier", page: "le quartier", color: "#8fdca0", note: 587.33 },
  { id: "echos", page: "les échos", color: "#ffb27a", note: 698.46 },
  { id: "livre", page: "le livre d’or", color: "#ff8f8a", note: 783.99 },
  { id: "autrice", page: "l’autrice", color: "#e6ebf6", note: 880 },
] as const;
export type CatId = (typeof CATS)[number]["id"];

/** The cats already found, on this device only. */
const KEY = "tallula-chats";
const NONE: readonly CatId[] = [];
let current: readonly CatId[] | null = null;
const listeners = new Set<() => void>();

export const getFound = (): readonly CatId[] => (current ??= load<{ found: CatId[] }>(KEY, { found: [] }).found.filter((id) => CATS.some((c) => c.id === id)));
export function find(id: CatId): number {
  if (!getFound().includes(id)) {
    current = [...getFound(), id];
    store(KEY, { found: current });
    listeners.forEach((l) => l());
  }
  return getFound().length;
}
/** Every cat goes back into hiding. */
export function hideAll(): void {
  current = NONE;
  store(KEY, { found: [] });
  listeners.forEach((l) => l());
}
export const useFound = (): readonly CatId[] => useSyncExternalStore((l) => (listeners.add(l), () => void listeners.delete(l)), getFound, () => NONE);
