import { describe, expect, it } from "vitest";
import { pieces, tighten } from "@/lib/passage";
import { plainText } from "@/lib/story";

const TEXT = "Elle marche *dans la rue* ce soir.";
describe("pieces", () => {
  it("gives back the whole text, with italics and overlapping marks", () => {
    const out = pieces(TEXT, [{ start: 5, end: 16, key: "a" }, { start: 12, end: 20, key: "b" }]);
    expect(out.map((p) => p.text).join("")).toBe(plainText(TEXT));
    expect(out.filter((p) => p.keys.includes("a")).map((p) => p.text).join("")).toBe(plainText(TEXT).slice(5, 16));
    expect(out.some((p) => p.keys.length === 2 && p.italic)).toBe(true);
    for (const p of out) expect(plainText(TEXT).startsWith(p.text, p.start)).toBe(true);
  });
  it("leaves an unmarked text alone", () => expect(pieces("Un mot.", [])).toEqual([{ text: "Un mot.", italic: false, start: 0, keys: [] }]));
});
it("tighten drops the blanks around a selection", () => {
  const [a, b] = tighten("Un  mot ici", 2, 8);
  expect("Un  mot ici".slice(a, b)).toBe("mot");
});
