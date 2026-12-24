"use client";
import { useSyncExternalStore } from "react";
import { DEFAULTS, KEY, type Prefs } from "./boot";
export type { Prefs };

export { DEFAULTS };
let current: Prefs | null = null;
const listeners = new Set<() => void>();
const system = (): Prefs => ({ ...DEFAULTS, contrast: matchMedia("(prefers-contrast: more)").matches, calm: matchMedia("(prefers-reduced-motion: reduce)").matches, sound: !(navigator as { connection?: { saveData?: boolean } }).connection?.saveData });

export function load<T>(key: string, fallback: T): T {
  try {
    return { ...fallback, ...(JSON.parse(localStorage.getItem(key) ?? "{}") as Partial<T>) };
  } catch {
    return fallback;
  }
}
export function store(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Private browsing: the choice simply lasts as long as the page
  }
}

export const getPrefs = (): Prefs => (current ??= load(KEY, system()));
export function setPrefs(patch: Partial<Prefs>): void {
  current = { ...getPrefs(), ...patch };
  store(KEY, current);
  apply(current);
  listeners.forEach((l) => l());
}
export const resetPrefs = () => setPrefs({ ...system(), theme: getPrefs().theme, sound: getPrefs().sound });

function apply(p: Prefs): void {
  const h = document.documentElement;
  Object.assign(h.dataset, { theme: p.theme, font: p.font, contrast: String(p.contrast), calm: String(p.calm) });
  h.style.setProperty("--size", String(p.size / 100));
  h.style.setProperty("--leading", String(p.leading / 100));
}
const subscribe = (l: () => void) => (listeners.add(l), () => void listeners.delete(l));
export const onPrefs = subscribe;
export const usePrefs = (): Prefs => useSyncExternalStore(subscribe, getPrefs, () => DEFAULTS);
