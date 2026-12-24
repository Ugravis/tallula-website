"use client";
import { flushSync } from "react-dom";
import { KEY } from "./boot";
import { getPrefs, setPrefs, store, type Prefs } from "./prefs";

/** The new theme spreads in a circle from the control that asked for it. */
export function switchTheme(theme: Prefs["theme"], from: Element): void {
  if (theme === getPrefs().theme) return;
  const change = () => flushSync(() => setPrefs({ theme }));
  if (getPrefs().calm || !document.startViewTransition) return change();
  // The change itself waits for a picture of the page: keep the choice now, in case the page closes first
  store(KEY, { ...getPrefs(), theme });
  const root = document.documentElement;
  const b = from.getBoundingClientRect();
  root.style.setProperty("--from", `${b.left + b.width / 2}px ${b.top + b.height / 2}px`);
  root.dataset.switching = "true";
  document.startViewTransition(change).finished.finally(() => delete root.dataset.switching);
}
