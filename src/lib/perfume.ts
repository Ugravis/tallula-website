/** The notes of the organ. `tone` is the sound of the key, `hue` its colour; both blend with the others. */
export const NOTES = [
  { id: "pluie", name: "Pluie", family: "tete", color: "#6da8e6", tone: 587.33 },
  { id: "amande", name: "Amande", family: "tete", color: "#f3cf90", tone: 659.25 },
  { id: "papier", name: "Vieux papier", family: "tete", color: "#e0c98a", tone: 783.99 },
  { id: "glycine", name: "Glycine", family: "tete", color: "#8d6be0", tone: 880 },
  { id: "rose", name: "Rose noire", family: "coeur", color: "#8f1030", tone: 293.66 },
  { id: "cacao", name: "Cacao", family: "coeur", color: "#6a3416", tone: 329.63 },
  { id: "vanille", name: "Vanille", family: "coeur", color: "#f0a83c", tone: 392 },
  { id: "peau", name: "Peau tiède", family: "coeur", color: "#eda189", tone: 440 },
  { id: "patchouli", name: "Patchouli", family: "fond", color: "#6e5a20", tone: 146.83 },
  { id: "santal", name: "Santal", family: "fond", color: "#cf7c46", tone: 164.81 },
  { id: "cedre", name: "Cèdre", family: "fond", color: "#96582c", tone: 196 },
  { id: "encens", name: "Encens", family: "fond", color: "#a8968a", tone: 220 },
] as const;
export type NoteId = (typeof NOTES)[number]["id"];
export const FAMILIES = { tete: "Notes de tête", coeur: "Notes de cœur", fond: "Notes de fond" } as const;
export const MAX_NOTES = 6;
export type Recipe = Partial<Record<NoteId, number>>;

export const noteOf = (id: string) => NOTES.find((n) => n.id === id);

/** Colour of the liquid: average weighted by the number of drops, mixed in linear light. */
export function blend(recipe: Recipe): string {
  const sum = [0, 0, 0];
  let weight = 0;
  for (const n of NOTES) {
    const w = recipe[n.id] ?? 0;
    weight += w;
    [1, 3, 5].forEach((at, i) => (sum[i]! += w * (parseInt(n.color.slice(at, at + 2), 16) / 255) ** 2.2));
  }
  if (!weight) return "#c9d4e6";
  return `#${sum.map((v) => Math.round((v / weight) ** (1 / 2.2) * 255).toString(16).padStart(2, "0")).join("")}`;
}

const HEAD: Record<NoteId, string> = {
  pluie: "Une averse sur le bitume", amande: "Une douceur un peu amère", papier: "Un livre qu’on ouvre", glycine: "Une grappe mouillée",
  rose: "une rose presque noire", cacao: "un carré de cacao amer", vanille: "une vanille sans sucre", peau: "une peau au réveil",
  patchouli: "la terre et l’ombre", santal: "un bois très doux", cedre: "un crayon qu’on taille", encens: "une église vide",
};
/** One sentence describing the blend, always the same for the same recipe. */
export function describe(recipe: Recipe): string {
  const top = (f: keyof typeof FAMILIES) => NOTES.filter((n) => n.family === f && recipe[n.id]).sort((a, b) => recipe[b.id]! - recipe[a.id]!)[0];
  const [t, c, f] = [top("tete"), top("coeur"), top("fond")];
  const parts = [t && HEAD[t.id], c && (t ? `puis ${HEAD[c.id]}` : HEAD[c.id]), f && (t || c ? `et, longtemps après, ${HEAD[f.id]}` : HEAD[f.id])].filter(Boolean) as string[];
  if (!parts.length) return "";
  const s = parts.join(", ").replace(", et,", " et,");
  return `${s[0]!.toUpperCase()}${s.slice(1)}.`;
}

/** Black or white, whichever reads best on a colour (at least 4.5 to 1 on any of them). */
export function inkOn(hex: string): "#000" | "#fff" {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b! > 0.179 ? "#000" : "#fff";
}

/** What draws each character to a perfume. The one who is drawn the most gives an opinion. */
const TASTES = {
  elle: { peau: 3, rose: 2 },
  chatte: { pluie: 3, peau: 1 },
  lui: { cacao: 3, patchouli: 2, papier: 1 },
  biscuits: { encens: 3, santal: 2, cedre: 2 },
  boutique: { amande: 3, vanille: 2, rose: 1 },
  enfant: { vanille: 3, peau: 1 },
  sonne: { cedre: 3, pluie: 2 },
  quinze: { glycine: 3, papier: 3 },
  dix: { rose: 3, patchouli: 2, glycine: 1 },
} as const satisfies Record<string, Recipe>;
export type Judge = keyof typeof TASTES;
export const JUDGES = Object.keys(TASTES) as Judge[];

/** Always the same judge for the same recipe; `strong` when the bottle is well filled. */
export function judge(recipe: Recipe): { who: Judge; strong: boolean } | null {
  const poured = Object.entries(recipe) as [NoteId, number][];
  if (poured.length < 2) return null;
  const drops = poured.reduce((n, [, d]) => n + d, 0);
  const score = (j: Judge) => poured.reduce((n, [id, d]) => n + d * ((TASTES[j] as Recipe)[id] ?? 0), 0);
  return { who: JUDGES.reduce((a, b) => (score(b) > score(a) ? b : a)), strong: drops > 5 };
}
