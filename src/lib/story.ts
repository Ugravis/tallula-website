/**
 * The story as data: scenes told by a voice, made of blocks with stable ids.
 * Readers' comments hang on those ids, so an edit must never renumber them.
 */
export const VOICES = {
  elle: { name: "Elle", note: "avant" },
  chatte: { name: "La chatte", note: "elle, ensuite" },
  coureur: { name: "Lui", note: "le coureur" },
  lune: { name: "À la lune", note: "le poème" },
  nuit: { name: "La nuit", note: "quelqu’un raconte" },
} as const;
export type Voice = keyof typeof VOICES;
export const isVoice = (v: string): v is Voice => v in VOICES;

export type Block = { id: string; kind: "prose" | "verse"; text: string };
export type Scene = { id: string; voice: Voice; blocks: Block[] };
export type Story = Scene[];

const SCENE_BREAK = /^\s*---\s*$/m;

/** Reads the editing format: `@voice`, blank lines between paragraphs, `> ` for verse, `---` between scenes. */
export function parseStory(source: string, newId: () => string): Story {
  return source
    .replace(/\r\n?/g, "\n")
    .split(SCENE_BREAK)
    .map((chunk) => chunk.trim())
    .filter(Boolean)
    .map((chunk) => {
      const head = /^@([a-z]+)[^\S\n]*(?:\n|$)/.exec(chunk);
      const voice = head?.[1] ?? "nuit";
      if (!isVoice(voice)) throw new StoryError(`Voix inconnue : « ${voice} »`);
      return { id: newId(), voice, blocks: parseBlocks(head ? chunk.slice(head[0].length) : chunk, newId) };
    })
    .filter((scene) => scene.blocks.length > 0);
}

export class StoryError extends Error {}

function parseBlocks(source: string, newId: () => string): Block[] {
  return source
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => {
      const lines = p.split("\n").map((l) => l.trim());
      return lines.every((l) => l.startsWith(">"))
        ? { id: newId(), kind: "verse", text: lines.map((l) => l.replace(/^>\s?/, "")).join("\n") }
        : { id: newId(), kind: "prose", text: lines.join(" ") };
    });
}

export function sceneToSource(scene: Pick<Scene, "voice" | "blocks">): string {
  const body = scene.blocks.map((b) => (b.kind === "verse" ? b.text.split("\n").map((l) => `> ${l}`).join("\n") : b.text));
  return [`@${scene.voice}`, ...body].join("\n\n");
}
export const storyToSource = (story: Story) => story.map(sceneToSource).join("\n\n---\n\n") + "\n";

/** What a reader sees and selects: no italic marks. Comment offsets count characters of this string. */
export const plainText = (text: string) => text.replace(/\*([^*]+)\*/g, "$1");

export type Run = { text: string; italic: boolean; start: number };
export function toRuns(text: string): Run[] {
  const runs: Run[] = [];
  let at = 0;
  for (const [i, part] of text.split(/\*([^*]+)\*/g).entries()) {
    if (part) runs.push({ text: part, italic: i % 2 === 1, start: at });
    at += part.length;
  }
  return runs;
}

/** French spacing. One character replaces one character, so offsets stay true. */
export const typeset = (text: string) =>
  text.replace(/ (?=[;!?])/g, "\u202f").replace(/ (?=[:»])/g, "\u00a0").replace(/(?<=[«—]) /g, "\u00a0");

export const countWords = (story: Story) =>
  story.reduce((n, s) => n + s.blocks.reduce((m, b) => m + (plainText(b.text).match(/[\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*/gu)?.length ?? 0), 0), 0);
export const readingMinutes = (words: number) => Math.max(1, Math.round(words / 215));

/**
 * Gives an edited story the ids of the blocks it comes from: first the identical ones,
 * then, in the gaps, the ones that still look alike.
 */
export function carryIds(before: Story, after: Story): Story {
  const old = before.flatMap((s) => s.blocks);
  const next = after.map((s) => ({ ...s, blocks: s.blocks.map((b) => ({ ...b })) }));
  const flat = next.flatMap((s) => s.blocks);
  const pairs = commonBlocks(old, flat);
  const taken = new Set(pairs.map(([i]) => i));
  const matched = new Set(pairs.map(([, j]) => j));
  for (const [i, j] of pairs) flat[j]!.id = old[i]!.id;

  flat.forEach((block, j) => {
    if (matched.has(j)) return;
    let best = -1;
    let score = 0.45;
    old.forEach((candidate, i) => {
      if (taken.has(i)) return;
      const s = likeness(candidate.text, block.text);
      if (s > score) [best, score] = [i, s];
    });
    if (best >= 0) {
      block.id = old[best]!.id;
      taken.add(best);
    }
  });

  const sceneOf = new Map(before.flatMap((s) => s.blocks.map((b) => [b.id, s.id] as const)));
  const used = new Set<string>();
  for (const scene of next) {
    const id = scene.blocks.map((b) => sceneOf.get(b.id)).find((s) => s && !used.has(s));
    if (id) scene.id = id;
    used.add(scene.id);
  }
  return next;
}

/** Longest common subsequence of identical blocks. */
function commonBlocks(a: Block[], b: Block[]): [number, number][] {
  const w = b.length + 1;
  const t = new Uint16Array((a.length + 1) * w);
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      t[i * w + j] = a[i]!.text === b[j]!.text ? t[(i + 1) * w + j + 1]! + 1 : Math.max(t[(i + 1) * w + j]!, t[i * w + j + 1]!);
  const out: [number, number][] = [];
  for (let i = 0, j = 0; i < a.length && j < b.length; ) {
    if (a[i]!.text === b[j]!.text) out.push([i++, j++]);
    else if (t[(i + 1) * w + j]! >= t[i * w + j + 1]!) i++;
    else j++;
  }
  return out;
}

/** Share of word pairs two paragraphs have in common, from 0 to 1. */
export function likeness(a: string, b: string): number {
  const grams = (s: string) => {
    const w = plainText(s).toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
    return new Set(w.length < 2 ? w : w.slice(1).map((x, i) => `${w[i]} ${x}`));
  };
  const [x, y] = [grams(a), grams(b)];
  if (!x.size || !y.size) return 0;
  let same = 0;
  for (const g of x) if (y.has(g)) same++;
  return (2 * same) / (x.size + y.size);
}

export type Anchor = { blockId: string; start: number; end: number; quote: string };

/** Finds where an anchored passage stands in the current text, or null when it is gone. */
export function locate(story: Story, a: Anchor): Anchor | null {
  const block = story.flatMap((s) => s.blocks).find((b) => b.id === a.blockId);
  if (!block) return null;
  const text = plainText(block.text);
  if (text.slice(a.start, a.end) === a.quote) return a;
  let best = -1;
  for (let i = text.indexOf(a.quote); i >= 0; i = text.indexOf(a.quote, i + 1))
    if (best < 0 || Math.abs(i - a.start) < Math.abs(best - a.start)) best = i;
  return best < 0 ? null : { ...a, start: best, end: best + a.quote.length };
}

export type DiffLine = { type: "same" | "added" | "removed"; text: string };
export function diffStories(before: Story, after: Story): DiffLine[] {
  const flat = (s: Story): Block[] => s.flatMap((x) => [{ id: "", kind: "prose", text: `— ${VOICES[x.voice].name} —` } as Block, ...x.blocks]);
  const [a, b] = [flat(before), flat(after)];
  const out: DiffLine[] = [];
  let [i, j] = [0, 0];
  for (const [x, y] of [...commonBlocks(a, b), [a.length, b.length] as [number, number]]) {
    while (i < x) out.push({ type: "removed", text: a[i++]!.text });
    while (j < y) out.push({ type: "added", text: b[j++]!.text });
    if (x < a.length) out.push({ type: "same", text: a[x]!.text });
    [i, j] = [x + 1, y + 1];
  }
  return out;
}
