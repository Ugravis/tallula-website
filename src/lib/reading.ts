"use client";
import { useSyncExternalStore } from "react";
import { load, store } from "./prefs";

/** Where the reader stopped. It never leaves the device. */
export type Reading = { block: string; pct: number; done: boolean };
const NONE: Reading = { block: "", pct: 0, done: false };
const KEY = "tallula-lecture";
let current: Reading | null = null;
const listeners = new Set<() => void>();

export const getReading = (): Reading => (current ??= load(KEY, NONE));
export function saveReading(patch: Partial<Reading>): void {
  const before = getReading();
  current = { ...before, ...patch };
  store(KEY, current);
  if (current.done) document.documentElement.dataset.done = "true";
  listeners.forEach((l) => l());
}
export const useReading = (): Reading =>
  useSyncExternalStore((l) => (listeners.add(l), () => void listeners.delete(l)), getReading, () => NONE);
