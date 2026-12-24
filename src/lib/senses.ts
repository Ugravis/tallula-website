/**
 * What a nose and an ear stop at, in everyday French. The reader uses it to light words up,
 * to let a colour cross the margin and to fade a sound in, so an edited text keeps its effects.
 */
const word = (list: string) => new RegExp(`(?<!\\p{L})(?:${list})(?!\\p{L})`, "giu");

export const HAZE = "#a48be0";
const GENERIC = word("odeurs?|odorant(?:e|s|es)?|parfum(?:s|ée?s?)?|senteurs?|effluves?|relents?|flair(?:e|er|ais|ait|é)?|humer?|hum(?:ais|ait|é)|narines?|truffe|arômes?");
/** These always smell of something. */
const NAMED: [string, RegExp][] = [
  ["#8d6be0", word("glycines?|lilas|violettes?|lavande")],
  ["#e8a640", word("vanille|biscuits?|cookies?|brioches?|boulangerie|beurre|miel")],
  ["#a8602e", word("cacao|chocolat|cannelle|café")],
  ["#9a8a3a", word("patchouli|humus|mousse")],
  ["#cf7c46", word("santal|cèdre|tabac|cuir")],
  ["#a8968a", word("encens|cendres?|fumée")],
  ["#6da8e6", word("shampoings?|savons?|lessive")],
  ["#d99a5a", word("croquettes?|pâtée")],
];
/** These only count next to a word of smell: a rose may be a colour, rain may just be weather. */
const SHY: [string, RegExp][] = [
  ["#c23a5e", word("roses?|peau")],
  ["#ecc27c", word("amandes?|pain")],
  ["#6da8e6", word("pluie|bitume|averse")],
  ["#7f9a4a", word("terre|herbe|feuilles?|bois")],
  ["#d99a5a", word("sueur|transpiration|gasoil|essence")],
];
const NOTICED = word("bruits?|vrombi\\p{L}*|voix|silence|souffle|cri|crisse(?:nt|ment)?|claque(?:nt|ment)?|gronde(?:nt|ment)?|miaul\\p{L}*|ronron\\p{L}*|moustaches|oreilles?|griffes?|coussinets?|bouge(?:nt|r)?|mouvements?|frémi\\p{L}*|lumières?|lueurs?|ombres?|reflets?|chaleur|tiède|chaud(?:e|s|es)?|froid(?:e|s|es)?|humide|mouillée?s?|yeux|regard|pluie|moteurs?|phares?|lune");

export type Span = { start: number; end: number };
const spans = (text: string, re: RegExp): Span[] => Array.from(text.matchAll(re), (m) => ({ start: m.index, end: m.index + m[0].length }));

/** Colours of the smells in a paragraph, in the order of the text. */
export function smells(text: string): string[] {
  const generic = spans(text, GENERIC).map((s) => ({ ...s, color: HAZE }));
  const find = (list: [string, RegExp][]) => list.flatMap(([color, re]) => spans(text, re).map((s) => ({ ...s, color })));
  const named = [...find(NAMED), ...(generic.length ? find(SHY) : [])].sort((a, b) => a.start - b.start);
  return [...new Set((named.length ? named : generic).map((s) => s.color))].slice(0, 3);
}

/** What the cat perceives, as ranges that never overlap. */
export function perceived(text: string): Span[] {
  const all = [GENERIC, NOTICED, ...NAMED.map(([, re]) => re)].flatMap((re) => spans(text, re)).sort((a, b) => a.start - b.start);
  return all.filter((s, i) => i === 0 || s.start >= all[i - 1]!.end);
}

const CUES = {
  pluie: word("pluies?|averses?|pleut|pleuvait|pleuvoir|orage|gouttes?|flaques?|trempée?s?"),
  pas: word("foulées?|coureurs?|courir|courait|courais|courent|je cours|il court|trottin\\p{L}*|baskets?|(?:bruits? de|ses|mes|tes|des|leurs) pas"),
  ronron: word("ronron\\p{L}*"),
  rue: word("voitures?|moteurs?|suv|klaxons?|portails?|trottoirs?|circulation|phares?|pneus?"),
} as const;
export type Cue = keyof typeof CUES;
/** Sounds a paragraph calls for. */
export const cues = (text: string): Cue[] => (Object.keys(CUES) as Cue[]).filter((c) => text.search(CUES[c]) >= 0);
