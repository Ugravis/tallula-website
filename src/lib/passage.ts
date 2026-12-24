import { toRuns, typeset } from "./story";

export type Mark = { start: number; end: number; key: string };
export type Piece = { text: string; italic: boolean; start: number; keys: string[] };

/** Cuts a paragraph at every italic and every comment boundary, so that overlapping passages can all be marked. */
export function pieces(source: string, marks: Mark[]): Piece[] {
  const cuts = [...new Set(marks.flatMap((m) => [m.start, m.end]))].sort((a, b) => a - b);
  return toRuns(source).flatMap((run) => {
    const end = run.start + run.text.length;
    const at = [run.start, ...cuts.filter((c) => c > run.start && c < end), end];
    return at.slice(0, -1).map((from, i) => ({
      text: run.text.slice(from - run.start, at[i + 1]! - run.start),
      italic: run.italic,
      start: from,
      keys: marks.filter((m) => m.start < at[i + 1]! && m.end > from).map((m) => m.key),
    }));
  });
}
export { typeset };

/** Trims spaces at both ends of a selected range. */
export function tighten(text: string, start: number, end: number): [number, number] {
  while (start < end && /\s/.test(text[start]!)) start++;
  while (end > start && /\s/.test(text[end - 1]!)) end--;
  return [start, end];
}
