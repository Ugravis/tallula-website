"use client";
import type { Cue } from "./senses";
import type { Voice } from "./story";
import { audio } from "./media";
import { NOTES } from "./perfume";
import { getPrefs, onPrefs, setPrefs, usePrefs } from "./prefs";
import { getWorn, onWorn } from "./worn";

/** Loops and their exact length in seconds: some decoders add silence at the end of a file. */
const LOOPS = { nuit: 73.44, aube: 57.6, pluie: 23, vent: 37, ronron: 15, pas: 16, rue: 30, concert: 60.952 } as const;
type Layer = keyof typeof LOOPS;
export type Mood = Voice | "site" | "toits" | "concert";
type Mix = { musique: number; pluie?: number; vent?: number; ronron?: number; pas?: number; rue?: number; concert?: number };

const MIX: Record<Mood, Mix> = {
  site: { musique: 0.75, vent: 0.35 },
  elle: { musique: 0.55, vent: 0.45 },
  lune: { musique: 0.95, vent: 0.15 },
  chatte: { musique: 0.4, vent: 0.4, ronron: 0.12 },
  coureur: { musique: 0.35, pluie: 0.18, pas: 0.12, vent: 0.15 },
  nuit: { musique: 0.7, ronron: 0.12, vent: 0.2 },
  toits: { musique: 0.6, vent: 0.6, ronron: 0.3 },
  concert: { musique: 0, concert: 0.62 },
};

/** A passage that speaks of rain or of a car lets it be heard, softly, while it is being read. */
const CUE: Record<Cue, number> = { pluie: 0.42, pas: 0.3, ronron: 0.36, rue: 0.3 };

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
/** Every loop but the concert goes through this filter, which the perfume darkens or opens. */
let tone: BiquadFilterNode | null = null;
const layers = new Map<Layer, Promise<GainNode | null>>();
let mood: Mood = "site";
let heard: Cue[] = [];
const level = () => (getPrefs().volume / 100) ** 1.6;

function layer(name: Layer): Promise<GainNode | null> {
  let l = layers.get(name);
  if (!l) {
    l = (async () => {
      const res = await fetch(audio(`${name}.m4a`));
      const buffer = await ctx!.decodeAudioData(await res.arrayBuffer());
      const gain = new GainNode(ctx!, { gain: 0 });
      const source = new AudioBufferSourceNode(ctx!, { buffer, loop: true, loopStart: 0, loopEnd: Math.min(buffer.duration, LOOPS[name]) });
      source.connect(gain).connect(name === "concert" ? master! : tone!);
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

/** Share of each family in the perfume, and how much of it there is. */
function scent() {
  const notes = getWorn()?.notes;
  const sum = { tete: 0, coeur: 0, fond: 0 };
  if (notes) for (const n of NOTES) sum[n.family] += notes[n.id] ?? 0;
  const all = sum.tete + sum.coeur + sum.fond;
  return all ? { notes: notes!, all, high: sum.tete / all, low: sum.fond / all } : null;
}

function mix(): void {
  if (!ctx || !awake) return;
  const on = getPrefs().sound && present;
  if (!on) {
    master!.gain.setTargetAtTime(0, ctx.currentTime, 0.25);
    setTimeout(() => !(getPrefs().sound && present) && void ctx!.suspend(), 1200);
    return;
  }
  if (!document.hidden) void ctx.resume();
  const m = MIX[mood];
  const s = mood === "concert" ? null : scent();
  const near = (c: Cue) => Math.max(m[c] ?? 0, heard.includes(c) ? CUE[c] : 0);
  const music = m.musique * (s ? 0.7 : 1);
  const dawn = getPrefs().theme === "aube";
  const want: Record<Layer, number> = {
    nuit: dawn ? 0 : music,
    aube: dawn ? music : 0,
    pluie: Math.max(near("pluie"), (s?.notes.pluie ?? 0) * 0.16),
    vent: m.vent ?? 0,
    ronron: Math.max(near("ronron"), (s?.notes.peau ?? 0) * 0.13),
    pas: near("pas"),
    rue: near("rue"),
    concert: m.concert ?? 0,
  };
  for (const name of Object.keys(LOOPS) as Layer[]) {
    if (!want[name] && !layers.has(name)) continue;
    // Read the mix again on arrival: the mood may have changed while the file was loading
    void layer(name).then((g) => g?.gain.setTargetAtTime(want[name], ctx!.currentTime, 1.6));
  }
  // Woods and resins muffle the music, head notes leave it bright
  tone!.frequency.setTargetAtTime(s ? 900 * 2 ** (4.2 * (1 - s.low) * (0.55 + 0.45 * s.high)) : 20000, ctx.currentTime, 1.2);
  master!.gain.setTargetAtTime(level(), ctx.currentTime, started ? 0.4 : 1.8);
  started = true;
  clearInterval(player);
  if (s) player = setInterval(perform, 400);
}

// --- The perfume, played over the music: base notes hold, heart notes swell, head notes fall like drops
let player: ReturnType<typeof setInterval> | undefined;
let out: GainNode | null = null;
const due = { fond: 0, coeur: 0, tete: 0 };
function perform(): void {
  const s = scent();
  if (!s || !ctx || ctx.state !== "running") return;
  const now = ctx.currentTime;
  for (const f of ["fond", "coeur", "tete"] as const) {
    if (due[f] > now + 0.6) continue;
    const at = Math.max(now + 0.05, due[f]);
    const mine = NOTES.filter((n) => n.family === f && s.notes[n.id]);
    if (f === "tete") {
      const n = mine[Math.floor(Math.random() * mine.length)];
      if (n && Math.random() < 0.35 + 0.2 * s.notes[n.id]!) voice(n.tone, at, 0.004, 2.6, 0.05 + 0.018 * s.notes[n.id]!, "sine", 3.01);
      due[f] = at + 0.51 * (1 + Math.floor(Math.random() * 4));
    } else if (f === "coeur") {
      for (const n of mine) voice(n.tone, at + Math.random() * 0.8, 2.6, 7, 0.03 + 0.012 * s.notes[n.id]!, "triangle", 2.003);
      due[f] = at + 6.1;
    } else {
      for (const n of mine) voice(n.tone / 2, at, 3.5, 11, 0.055 + 0.02 * s.notes[n.id]!, "sine", 2.002);
      due[f] = at + 8.2;
    }
  }
}
function voice(f: number, at: number, rise: number, long: number, gain: number, type: OscillatorType, partial: number): void {
  const g = new GainNode(ctx!, { gain: 0 });
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(gain, at + rise);
  g.gain.exponentialRampToValueAtTime(0.0001, at + long);
  g.connect(out!);
  for (const [k, a] of [[1, 1], [partial, 0.22]] as const) {
    const o = new OscillatorNode(ctx!, { frequency: f * k, type, detune: Math.random() * 6 - 3 });
    o.connect(new GainNode(ctx!, { gain: a })).connect(g);
    o.start(at);
    o.stop(at + long + 0.05);
  }
}

let present = false;
/** Whether the browser has let the page be heard. Until then nothing is downloaded. */
let awake = false;
let started = false;
export function setMood(next: Mood, cues: Cue[] = []): void {
  if (next === mood && cues.join() === heard.join()) return;
  [mood, heard] = [next, cues];
  mix();
}
function build(): void {
  if (ctx) return;
  ctx = new AudioContext();
  master = new GainNode(ctx, { gain: 0 });
  master.connect(ctx.destination);
  tone = new BiquadFilterNode(ctx, { type: "lowpass", frequency: 20000, Q: 0.4 });
  tone.connect(master);
  out = new GainNode(ctx, { gain: 0.9 });
  const echo = new DelayNode(ctx, { delayTime: 0.51 });
  const back = new GainNode(ctx, { gain: 0.42 });
  out.connect(master);
  out.connect(echo).connect(back).connect(echo);
  back.connect(master);
  const heardNow = () => {
    if (awake || ctx!.state !== "running") return;
    awake = true;
    mix();
  };
  ctx.addEventListener("statechange", heardNow);
  onPrefs(mix);
  onWorn(mix);
  document.addEventListener("visibilitychange", () => (document.hidden ? void ctx!.suspend() : mix()));
}

function wake(): void {
  build();
  void ctx!.resume();
}

/**
 * The ambience is on unless the reader turned it off. It tries to play as soon as the page opens. Most browsers
 * only let a page be heard once someone has touched it: it then fades in at the first click, tap or key.
 */
export function openSound(): () => void {
  present = true;
  const gestures = ["pointerdown", "pointerup", "click", "keydown"] as const;
  const start = (e: Event) => {
    if (!getPrefs().sound || (e instanceof KeyboardEvent && (e.key === "Escape" || e.key === "Tab"))) return;
    wake();
    if (awake) stop();
  };
  const stop = () => gestures.forEach((g) => removeEventListener(g, start, true));
  if (awake) mix();
  else {
    gestures.forEach((g) => addEventListener(g, start, true));
    if (getPrefs().sound) wake();
  }
  return () => {
    stop();
    present = false;
    mix();
  };
}
export function setSound(sound: boolean): void {
  if (sound) wake();
  setPrefs({ sound });
  mix();
}
export const toggleSound = () => setSound(!getPrefs().sound);
export const useSound = () => usePrefs().sound;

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

/** A star falling: a breath of air that comes down, and one low glass note, almost nothing. */
export function fall(): void {
  bench ??= new AudioContext();
  void bench.resume();
  const t = bench.currentTime + 0.01;
  const out = new GainNode(bench, { gain: level() * 0.5 });
  out.connect(bench.destination);
  const air = new AudioBuffer({ length: bench.sampleRate * 1.6, sampleRate: bench.sampleRate });
  const data = air.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const noise = new AudioBufferSourceNode(bench, { buffer: air });
  const band = new BiquadFilterNode(bench, { type: "bandpass", frequency: 2600, Q: 2.5 });
  band.frequency.setValueAtTime(2600, t);
  band.frequency.exponentialRampToValueAtTime(420, t + 1.4);
  const breath = new GainNode(bench, { gain: 0 });
  breath.gain.setValueAtTime(0, t);
  breath.gain.linearRampToValueAtTime(0.09, t + 0.35);
  breath.gain.linearRampToValueAtTime(0, t + 1.5);
  noise.connect(band).connect(breath).connect(out);
  noise.start(t);
  const note = new OscillatorNode(bench, { frequency: 440 });
  const soft = new GainNode(bench, { gain: 0 });
  soft.gain.setValueAtTime(0, t + 0.5);
  soft.gain.linearRampToValueAtTime(0.05, t + 0.9);
  soft.gain.exponentialRampToValueAtTime(0.0001, t + 3);
  note.connect(soft).connect(out);
  note.start(t);
  note.stop(t + 3.1);
}
