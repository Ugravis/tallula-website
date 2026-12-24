import { expect, test } from "vitest";
import { cues, HAZE, perceived, smells } from "@/lib/senses";

test("a named smell gives its colour, a vague one a haze, and nothing gives nothing", () => {
  expect(smells("Un biscuit à la vanille refroidit.")).toEqual(["#e8a640"]);
  expect(smells("Il reste une odeur dans le couloir.")).toEqual([HAZE]);
  expect(smells("Elle portait une robe rose.")).toEqual([]);
  expect(smells("L’odeur des roses.")).toEqual(["#c23a5e"]);
});

test("words are whole words, accents included, and never overlap", () => {
  const text = "La lumière bouge, l’ombre aussi. Le parfumeur dort.";
  expect(perceived(text).map((s) => text.slice(s.start, s.end))).toEqual(["lumière", "bouge", "ombre"]);
});

test("a passage calls for the sounds it speaks of", () => {
  expect(cues("La pluie tombe sur une voiture.")).toEqual(["pluie", "rue"]);
  expect(cues("Je n’ai pas le temps.")).toEqual([]);
});
