import { describe, expect, it } from "vitest";
import { parseEducationState } from "./useEducationState";

const legacy = () => ({
  children: [
    {
      id: "child-1",
      name: "Maya",
      age: 9,
      saved: 4000,
      monthly: 150,
      locked: false,
      mix: { id: "balanced", rate: 0.05 },
      manualMix: true,
      cost: null,
    },
    {
      id: "child-2",
      name: "Leo",
      age: 4,
      saved: 0,
      monthly: 150,
      locked: true,
      mix: { id: "growth", rate: 0.065 },
      manualMix: false,
      cost: 18000,
    },
  ],
  totalMonthly: 300,
  cost: 20000,
  resp: true,
  glide: false,
  band: false,
});

describe("education saved-state migration", () => {
  it("keeps an existing saved family and adds new defaults", () => {
    const state = parseEducationState(legacy());
    expect(state).not.toBeNull();
    expect(state!.children.map((c) => c.name)).toEqual(["Maya", "Leo"]);
    expect(state!.children[1].cost).toBe(18000);
    expect(state!.children[1].locked).toBe(true);
    expect(state!.children[0].mix.rate).toBe(0.05);
    expect(state!.glide).toBe(false);
    expect(state!.cost).toBe(20000);
    expect(state!.schoolType).toBe("custom");
    expect(state!.province).toBe("ON");
    expect(state!.educationInflation).toBe(0.03);
    expect(state!.dollarView).toBe("future");
    expect(state!.children[0].grantsReceived).toBe(0);
  });
  it("infers the school preset from a matching legacy cost", () => {
    expect(parseEducationState({ ...legacy(), cost: 28000 })!.schoolType).toBe("university-away");
    expect(parseEducationState({ ...legacy(), cost: 12000 })!.schoolType).toBe("college-home");
  });
  it("replaces invalid new fields without resetting the plan", () => {
    const state = parseEducationState({
      ...legacy(),
      educationInflation: 4,
      province: "XX",
      catchUp: "yes",
      schoolType: "moon",
      dollarView: "sideways",
      children: legacy().children.map((c) => ({
        ...c,
        grantsReceived: 99999,
        qesiReceived: -1,
        bcReceived: "no",
        respContributionsReceived: 80000,
      })),
    });
    expect(state!.children[0].saved).toBe(4000);
    expect(state!.educationInflation).toBe(0.03);
    expect(state!.province).toBe("ON");
    expect(state!.catchUp).toBe(false);
    expect(state!.schoolType).toBe("custom");
    expect(state!.dollarView).toBe("future");
    expect(state!.children[0].grantsReceived).toBe(0);
    expect(state!.children[0].qesiReceived).toBe(0);
    expect(state!.children[0].bcReceived).toBe(false);
    expect(state!.children[0].respContributionsReceived).toBe(0);
  });
  it("keeps valid new fields", () => {
    const state = parseEducationState({
      ...legacy(),
      educationInflation: 0.04,
      province: "QC",
      catchUp: true,
      schoolType: "university-home",
      dollarView: "today",
    });
    expect(state).toMatchObject({
      educationInflation: 0.04,
      province: "QC",
      catchUp: true,
      schoolType: "university-home",
      dollarView: "today",
    });
  });
  it("rejects data that is not an education plan", () => {
    expect(parseEducationState(null)).toBeNull();
    expect(parseEducationState({ children: [] })).toBeNull();
    expect(parseEducationState({ ...legacy(), children: [{ ...legacy().children[0], age: 30 }] })).toBeNull();
  });
});
