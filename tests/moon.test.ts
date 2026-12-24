import { describe, expect, it } from "vitest";
import { moonAt, moonPath } from "@/lib/moon";

describe("moon", () => {
  // Published instants: new moon 12 Aug 2026 17:37 UTC (total eclipse), full moon 28 Aug 2026 04:18 UTC
  it("knows a new moon", () => {
    expect(moonAt(new Date("2026-08-12T17:45:00Z")).lit).toBeLessThan(0.002);
    expect(moonAt(new Date("2026-08-12T12:00:00Z")).dark).toBe(true);
    expect(moonAt(new Date("2026-08-09T12:00:00Z")).dark).toBe(false);
  });
  it("knows a full moon", () => expect(moonAt(new Date("2026-08-28T04:18:00Z")).lit).toBeGreaterThan(0.99));
  it("announces the next moonless night", () => {
    const d = moonAt(new Date("2026-08-01T00:00:00Z")).nextDark;
    expect(Math.abs(d.getTime() - Date.parse("2026-08-12T17:37:00Z"))).toBeLessThan(2 * 36e5);
  });
  it("draws a path", () => expect(moonPath(0.25, 10)).toMatch(/^M0 -10A10 10/));
});
