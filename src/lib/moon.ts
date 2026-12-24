/** Moon phase from the mean synodic month, corrected by the largest periodic terms (error under two hours). */
const NEW_MOON = Date.UTC(2000, 0, 6, 18, 14) / 864e5;
export const SYNODIC = 29.530588853;
const rad = Math.PI / 180;

/** Instant of the k-th new moon since January 2000, in days since the Unix epoch. */
function newMoon(k: number): number {
  const T = k / 1236.85;
  const M = (2.5534 + 29.1053567 * k) * rad;
  const Mp = (201.5643 + 385.81693528 * k + 0.0107582 * T * T) * rad;
  const F = (160.7108 + 390.67050284 * k) * rad;
  const jde = 2451550.09766 + SYNODIC * k + 0.00015437 * T * T;
  const fix = -0.4072 * Math.sin(Mp) + 0.17241 * Math.sin(M) + 0.01608 * Math.sin(2 * Mp) + 0.01039 * Math.sin(2 * F) + 0.00739 * Math.sin(Mp - M) - 0.00514 * Math.sin(Mp + M);
  return jde + fix - 2440587.5;
}

export type Moon = { age: number; phase: number; lit: number; name: string; dark: boolean; nextDark: Date };

export function moonAt(date: Date): Moon {
  const now = date.getTime() / 864e5;
  let k = Math.floor((now - NEW_MOON) / SYNODIC) + 1;
  while (newMoon(k) > now) k--;
  const [last, next] = [newMoon(k), newMoon(k + 1)];
  const phase = (now - last) / (next - last);
  const age = now - last;
  const dark = age < 1.5 || next - now < 1.5;
  return { age, phase, lit: (1 - Math.cos(2 * Math.PI * phase)) / 2, name: nameOf(phase, dark), dark, nextDark: new Date((dark && age < 1.5 ? last : next) * 864e5) };
}

function nameOf(p: number, dark: boolean): string {
  if (dark) return "nuit sans lune";
  if (p < 0.22) return "premier croissant";
  if (p < 0.28) return "premier quartier";
  if (p < 0.46) return "lune gibbeuse croissante";
  if (p < 0.54) return "pleine lune";
  if (p < 0.72) return "lune gibbeuse décroissante";
  if (p < 0.78) return "dernier quartier";
  return "dernier croissant";
}

/** SVG path of the lit part of a moon of radius r centred on 0,0. */
export function moonPath(phase: number, r: number): string {
  const k = Math.cos(2 * Math.PI * phase) * r;
  const waxing = phase < 0.5;
  const n = (v: number) => +v.toFixed(2);
  return `M0 ${-r}A${r} ${r} 0 0 ${waxing ? 1 : 0} 0 ${r}A${n(Math.abs(k))} ${r} 0 0 ${k > 0 === waxing ? 0 : 1} 0 ${-r}`;
}
