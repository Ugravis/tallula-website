"use client";
import { useSyncExternalStore } from "react";
import type { Voice } from "./story";
import { getPrefs, onPrefs } from "./prefs";

/** Loops and their exact length in seconds: some decoders add silence at the end of a file. */
const LOOPS = { nuit: 73.44, aube: 57.6, pluie: 23, vent: 37, ronron: 15, concert: 60.952 } as const;
type Layer = keyof typeof LOOPS;
export type Mood = Voice | "site" | "toits" | "concert";
type Mix = { musique: number; pluie?: number; vent?: number; ronron?: number; concert?: number };

const MIX: Record<Mood, Mix> = {
  site: { musique: 0.75, vent: 0.35 },
  elle: { musique: 0.55, vent: 0.45 },
  lune: { musique: 0.95, vent: 0.15 },
  chatte: { musique: 0.4, vent: 0.4, ronron: 0.4 },
  coureur: { musique: 0.35, pluie: 0.5, vent: 0.15 },
  nuit: { musique: 0.7, ronron: 0.35, vent: 0.2 },
  toits: { musique: 0.6, vent: 0.6, ronron: 0.3 },
  concert: { musique: 0, concert: 0.62 },
};

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
const layers = new Map<Layer, Promise<GainNode | null>>();
let mood: Mood = "site";
let playing = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const level = () => (getPrefs().volume / 100) ** 1.6;

function layer(name: Layer): Promise<GainNode | null> {
  let l = layers.get(name);
  if (!l) {
    l = (async () => {
      const res = await fetch(`/audio/${name}.m4a`);
      const buffer = await ctx!.decodeAudioData(await res.arrayBuffer());
      const gain = new GainNode(ctx!, { gain: 0 });
      const source = new AudioBufferSourceNode(ctx!, { buffer, loop: true, loopStart: 0, loopEnd: Math.min(buffer.duration, LOOPS[name]) });
      source.connect(gain).connect(master!);
      source.start();
      return gain;
    })().catch(() => {
      layers.delete(name);
      return null;
    });
    layers.set(name, l);
  }
  return l;
}

function mix(): void {
  if (!ctx || !playing) return;
  const m = MIX[mood];
  const dawn = getPrefs().theme === "aube";
  const want: Record<Layer, number> = { nuit: dawn ? 0 : m.musique, aube: dawn ? m.musique : 0, pluie: m.pluie ?? 0, vent: m.vent ?? 0, ronron: m.ronron ?? 0, concert: m.concert ?? 0 };
  for (const name of Object.keys(LOOPS) as Layer[]) {
    if (!want[name] && !layers.has(name)) continue;
    // Read the mix again on arrival: the mood may have changed while the file was loading
    void layer(name).then((g) => g?.gain.setTargetAtTime(want[name], ctx!.currentTime, 1.6));
  }
  master!.gain.setTargetAtTime(level(), ctx.currentTime, 0.4);
}

export function setMood(next: Mood): void {
  if (next === mood) return;
  mood = next;
  mix();
}
export async function toggleSound(): Promise<void> {
  if (!ctx) {
    ctx = new AudioContext();
    master = new GainNode(ctx, { gain: 0 });
    master.connect(ctx.destination);
    onPrefs(mix);
    document.addEventListener("visibilitychange", () => void (document.hidden ? ctx!.suspend() : playing && ctx!.resume()));
  }
  playing = !playing;
  emit();
  if (playing) {
    await ctx.resume();
    mix();
  } else {
    master!.gain.setTargetAtTime(0, ctx.currentTime, 0.25);
    setTimeout(() => !playing && void ctx!.suspend(), 1200);
  }
}
export const useSound = () => useSyncExternalStore((l) => (listeners.add(l), () => void listeners.delete(l)), () => playing, () => false);

/** A soft glass note, for the organ. Works even when the ambience is off: the reader has just touched a key. */
let bench: AudioContext | null = null;
export function ring(tones: number[], strength = 1): void {
  bench ??= new AudioContext();
  void bench.resume();
  const t = bench.currentTime + 0.01;
  const out = new GainNode(bench, { gain: level() * 0.5 * strength });
  const delay = new DelayNode(bench, { delayTime: 0.31 });
  const back = new GainNode(bench, { gain: 0.38 });
  out.connect(bench.destination);
  out.connect(delay).connect(back).connect(delay);
  back.connect(bench.destination);
  tones.forEach((f, i) => {
    for (const [k, a, d] of [[1, 0.3, 2.6], [2.01, 0.1, 1.5], [3.02, 0.045, 0.8], [5.4, 0.02, 0.3]] as const) {
      const g = new GainNode(bench!, { gain: 0 });
      const o = new OscillatorNode(bench!, { frequency: f * k });
      const at = t + i * 0.09;
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(a / Math.sqrt(tones.length), at + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, at + d);
      o.connect(g).connect(out);
      o.start(at);
      o.stop(at + d + 0.05);
    }
  });
}
