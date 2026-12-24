import { expect, it } from "vitest";
import { ceiling } from "@/features/admin/charts";

it("the top gridline is round and above the data", () => {
  expect([0, 3, 7, 12, 34, 180, 999].map(ceiling)).toEqual([4, 4, 10, 20, 40, 200, 1000]);
});
