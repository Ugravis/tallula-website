"use client";
import { useSyncExternalStore } from "react";

const never = () => () => {};
/** False on the server and during the first render, then true: for what depends on the reader's own clock. */
export const useMounted = (): boolean => useSyncExternalStore(never, () => true, () => false);

export function useMedia(query: string, fallback: boolean): boolean {
  return useSyncExternalStore((l) => {
    const m = matchMedia(query);
    m.addEventListener("change", l);
    return () => m.removeEventListener("change", l);
  }, () => matchMedia(query).matches, () => fallback);
}

const everyMinute = (l: () => void) => {
  const t = setInterval(l, 60_000);
  return () => clearInterval(t);
};
/** Hour of the reader's clock, or -1 before it is known. */
export const useHour = (): number => useSyncExternalStore(everyMinute, () => new Date().getHours(), () => -1);
/** A value of the address bar, to look at things ahead of their time. */
export const useParam = (name: string): string | null => useSyncExternalStore(never, () => new URLSearchParams(location.search).get(name), () => null);
