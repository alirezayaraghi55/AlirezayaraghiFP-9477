import { describe, expect, it } from "vitest";
import { matchesStoredShape } from "./useToolsState";
import { educationDefaults, createChild } from "../lib/finance/education";
import { retirementDefaults } from "../lib/finance/retirement";

describe("saved calculator input validation", () => {
  it("rejects null, missing fields and invalid numeric values", () => {
    const defaults = educationDefaults();
    expect(matchesStoredShape(null, defaults)).toBe(false);
    expect(matchesStoredShape({}, defaults)).toBe(false);
    expect(matchesStoredShape({ ...defaults, cost: -1 }, defaults)).toBe(false);
    expect(matchesStoredShape({ ...defaults, cost: Infinity }, defaults)).toBe(false);
  });
  it("accepts five children and rejects empty or oversized lists", () => {
    const defaults = educationDefaults();
    expect(
      matchesStoredShape(
        { ...defaults, children: Array.from({ length: 5 }, (_, i) => createChild(i)) },
        defaults,
      ),
    ).toBe(true);
    expect(matchesStoredShape({ ...defaults, children: [] }, defaults)).toBe(false);
    expect(
      matchesStoredShape(
        { ...defaults, children: Array.from({ length: 6 }, (_, i) => createChild(i)) },
        defaults,
      ),
    ).toBe(false);
    expect(
      matchesStoredShape({ ...defaults, children: [{ ...createChild(0), age: 18 }] }, defaults),
    ).toBe(false);
  });
  it("requires both stored partner records and bounded returns", () => {
    const defaults = retirementDefaults();
    expect(matchesStoredShape(defaults, defaults)).toBe(true);
    expect(matchesStoredShape({ ...defaults, people: [defaults.people[0]] }, defaults)).toBe(false);
    expect(matchesStoredShape({ ...defaults, pre: { ...defaults.pre, rate: 1 } }, defaults)).toBe(
      false,
    );
  });
  it("preserves chosen mixes without optional portfolio description fields", () => {
    const defaults = retirementDefaults();
    expect(
      matchesStoredShape(
        { ...defaults, joint: true, post: { id: "custom", rate: 0.045 } },
        defaults,
      ),
    ).toBe(true);
  });
});
