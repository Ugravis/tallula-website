import { describe, expect, it } from "vitest";
import { carryIds, countWords, diffStories, likeness, locate, parseStory, plainText, sceneToSource, storyToSource, toRuns, typeset } from "@/lib/story";

let n = 0;
const id = () => `b${++n}`;
const SOURCE = `@elle

— Il fait nuit ?

Je marche dans *la rue vide* depuis une heure.

> Un vers
> Un autre vers

---

@coureur

Je ferme la porte et je pose les clés sur la table.
`;

describe("story format", () => {
  it("survives a round trip", () => {
    const story = parseStory(SOURCE, id);
    expect(story.map((s) => s.voice)).toEqual(["elle", "coureur"]);
    expect(story[0]!.blocks.map((b) => b.kind)).toEqual(["prose", "prose", "verse"]);
    expect(storyToSource(story)).toBe(SOURCE);
    expect(sceneToSource(story[1]!)).toContain("@coureur");
  });
  it("rejects an unknown voice", () => expect(() => parseStory("@chien\n\nOuaf", id)).toThrow(/Voix inconnue/));
  it("splits italics and keeps offsets on the visible text", () => {
    const text = "Je marche dans *la rue vide* depuis.";
    const plain = plainText(text);
    for (const r of toRuns(text)) expect(plain.slice(r.start, r.start + r.text.length)).toBe(r.text);
    expect(toRuns(text).filter((r) => r.italic).map((r) => r.text)).toEqual(["la rue vide"]);
  });
  it("sets French spaces without changing the length", () => {
    const s = "« Quoi ? » dit-elle : rien !";
    expect(typeset(s)).toHaveLength(s.length);
    expect(typeset(s)).toBe("«\u00a0Quoi\u202f?\u00a0» dit-elle\u00a0: rien\u202f!");
  });
  it("counts words the French way", () => expect(countWords(parseStory("L’enfant s’est-il endormi ?", id))).toBe(3));
});

describe("editing", () => {
  it("keeps the ids of unchanged, corrected and moved paragraphs", () => {
    const before = parseStory(SOURCE, id);
    const after = carryIds(before, parseStory(SOURCE.replace("depuis une heure", "depuis deux heures").replace("— Il fait nuit ?", "Un paragraphe entièrement nouveau.\n\n— Il fait nuit ?"), id));
    const [a, b] = [before[0]!.blocks, after[0]!.blocks];
    expect(b).toHaveLength(4);
    expect(b[1]!.id).toBe(a[0]!.id);
    expect(b[2]!.id).toBe(a[1]!.id);
    expect(b[3]!.id).toBe(a[2]!.id);
    expect(a.map((x) => x.id)).not.toContain(b[0]!.id);
    expect(after.map((s) => s.id)).toEqual(before.map((s) => s.id));
  });
  it("follows a commented passage through an edit, and lets it go when it is cut", () => {
    const before = parseStory(SOURCE, id);
    const block = before[0]!.blocks[1]!;
    const start = plainText(block.text).indexOf("rue vide");
    const anchor = { blockId: block.id, start, end: start + 8, quote: "rue vide" };
    expect(locate(before, anchor)).toEqual(anchor);
    const moved = carryIds(before, parseStory(SOURCE.replace("Je marche", "Seule, je marche"), id));
    expect(locate(moved, anchor)?.start).toBe(start + 7);
    const cut = carryIds(before, parseStory(SOURCE.replace("*la rue vide*", "le parc"), id));
    expect(locate(cut, anchor)).toBeNull();
  });
  it("measures likeness", () => {
    expect(likeness("un deux trois quatre", "un deux trois quatre")).toBe(1);
    expect(likeness("un deux trois", "rien à voir")).toBe(0);
  });
  it("lists what changed between two versions", () => {
    const a = parseStory(SOURCE, id);
    const b = parseStory(SOURCE.replace("Je ferme", "J’ouvre"), id);
    const d = diffStories(a, b);
    expect(d.filter((l) => l.type === "removed")).toHaveLength(1);
    expect(d.filter((l) => l.type === "added")).toHaveLength(1);
  });
});
