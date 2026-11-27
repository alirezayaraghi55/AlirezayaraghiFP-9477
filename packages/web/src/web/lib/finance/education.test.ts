import { describe, it, expect } from "vitest";
import {
  createChild,
  educationDefaults,
  educationProjection,
  educationActions,
  educationScenarios,
  educationRisk,
  grantOptimizer,
  migrateEducationInput,
  solveEducationMonthly,
  type Child,
  type EducationInput,
} from "./education";

const fixture = (): { child: Child; input: EducationInput } => {
  const input = { ...educationDefaults(), glide: false, catchUp: false, cost: 28000 };
  const child: Child = {
    ...createChild(0),
    age: 6,
    saved: 1000,
    monthly: 200,
    mix: { id: "custom", rate: 0.065 },
    manualMix: true,
  };
  return { child, input: { ...input, children: [child] } };
};

describe("Education acceptance fixture", () => {
  it("matches the approved worked example within $10", () => {
    const { child, input } = fixture();
    const r = educationProjection(child, input, 0.03);
    expect(Math.abs(r.needed - 167015.85)).toBeLessThan(10);
    expect(r.contributions).toBeCloseTo(28800, 6);
    expect(r.grant).toBeCloseTo(5760, 6);
    expect(Math.abs(r.savingsAt18 - 53901.19)).toBeLessThan(10);
    expect(Math.abs(r.schoolGrowth - 908.69)).toBeLessThan(10);
    expect(Math.abs(r.shortfall - 112205.97)).toBeLessThan(10);
    expect(Math.abs(r.funded - 32.82)).toBeLessThan(0.05);
    expect(solveEducationMonthly(child, input, 0.03)).toBe(653);
  });
  it("keeps the breakdown identity", () => {
    const { child, input } = fixture();
    const r = educationProjection(child, input, 0.03);
    expect(r.needed - r.savingsAt18 - r.schoolGrowth).toBeCloseTo(r.shortfall - r.surplus, 6);
  });
  it("withdraws each inflated year at the start of school", () => {
    const { child, input } = fixture();
    const school = educationProjection(child, input, 0.03).points.filter((p) => p.withdrawal > 0 || p.shortfall > 0);
    expect(school).toHaveLength(4);
    school.forEach((p, k) => expect(p.goal).toBeCloseTo(28000 * 1.03 ** (12 + k), 6));
  });
  it("suggests about $8 more per month for $240 more CESG", () => {
    const { child, input } = fixture();
    const o = grantOptimizer(child, input, 0.03)!;
    expect(Math.round(o.monthly)).toBe(8);
    expect(o.grant).toBeCloseTo(240, 0);
  });
});

describe("Education grant rules", () => {
  it("adds catch-up CESG only while unused room exists", () => {
    const { child, input } = fixture();
    const base = { ...child, monthly: 5000 / 12 };
    const ordinary = educationProjection(base, input, 0.03);
    const catchUp = educationProjection(base, { ...input, catchUp: true }, 0.03);
    expect(ordinary.grant).toBeCloseTo(6000, 6);
    expect(catchUp.grant).toBeCloseTo(7200, 6);
    const usedRoom = educationProjection({ ...base, grantsReceived: 3500 }, { ...input, catchUp: true }, 0.03);
    expect(usedRoom.grant).toBeCloseTo(3700, 6);
  });
  it("deducts grants already received from the lifetime limit", () => {
    const { child, input } = fixture();
    const r = educationProjection({ ...child, age: 10, monthly: 500, grantsReceived: 6000 }, input, 0.03);
    expect(r.grant).toBeCloseTo(1200, 6);
  });
  it("applies the 16–17 eligibility rule", () => {
    const { child, input } = fixture();
    const noHistory = educationProjection({ ...child, age: 16, monthly: 200 }, input, 0.03);
    expect(noHistory.grant).toBe(0);
    const history = educationProjection({ ...child, age: 16, monthly: 200, eligible16: true }, input, 0.03);
    expect(history.grant).toBeCloseTo(960, 6);
    const modelled = educationProjection({ ...child, age: 12, monthly: 200 }, input, 0.03);
    expect(modelled.points.at(-6)!.grant).toBeCloseTo(480 * 6, 6);
  });
  it("adds the BC grant once between ages 6 and 8", () => {
    const { child, input } = fixture();
    const bc = { ...input, province: "BC" };
    expect(educationProjection({ ...child, age: 6 }, bc, 0.03).provincialGrant).toBe(1200);
    expect(educationProjection({ ...child, age: 2 }, bc, 0.03).provincialGrant).toBe(1200);
    expect(educationProjection({ ...child, age: 9 }, bc, 0.03).provincialGrant).toBe(0);
    expect(educationProjection({ ...child, age: 6, bcReceived: true }, bc, 0.03).provincialGrant).toBe(0);
    expect(educationProjection({ ...child, age: 6 }, { ...bc, resp: false }, 0.03).provincialGrant).toBe(0);
  });
  it("adds QESI at 10% up to $250 a year and $3,600 lifetime", () => {
    const { child, input } = fixture();
    const qc = { ...input, province: "QC" };
    expect(educationProjection({ ...child, age: 15, monthly: 2500 / 12 }, qc, 0.03).provincialGrant).toBeCloseTo(
      750,
      6,
    );
    const near = educationProjection({ ...child, age: 10, monthly: 2500 / 12, qesiReceived: 3500 }, qc, 0.03);
    expect(near.provincialGrant).toBeCloseTo(100, 6);
    expect(educationProjection({ ...child, age: 15 }, input, 0.03).provincialGrant).toBe(0);
  });
});

describe("Education actions and presentation", () => {
  it("solves all three close-gap actions", () => {
    const { child, input } = fixture();
    const a = educationActions(child, input, 0.03);
    expect(a.monthly).toBe(653);
    expect(educationProjection({ ...child, saved: child.saved + a.lumpSum! }, input, 0.03).shortfall).toBeLessThanOrEqual(
      0.001,
    );
    expect(educationProjection({ ...child, cost: a.annualCost }, input, 0.03).shortfall).toBeLessThanOrEqual(0.001);
    expect(educationProjection({ ...child, cost: a.annualCost + 2 }, input, 0.03).shortfall).toBeGreaterThan(0);
  });
  it("orders tough, typical and strong scenarios", () => {
    const { child, input } = fixture();
    const [tough, typical, strong] = educationScenarios(child, input, 0.03);
    expect(tough.savingsAt18).toBeLessThan(typical.savingsAt18);
    expect(strong.savingsAt18).toBeGreaterThan(typical.savingsAt18);
  });
  it("labels severe-year risk", () => {
    expect(educationRisk({ id: "growth", rate: 0.065 })).toContain("30–40%");
    expect(educationRisk({ id: "balanced", rate: 0.05 })).toContain("15–20%");
    expect(educationRisk({ id: "income", rate: 0.04 })).toContain("5–10%");
  });
  it("migrates saved plans without discarding choices", () => {
    const old = { children: [{ ...createChild(0), age: 9, saved: 4000 }], totalMonthly: 300, cost: 20000, resp: true, glide: false, band: false } as EducationInput;
    const m = migrateEducationInput(old);
    expect(m.cost).toBe(20000);
    expect(m.schoolType).toBe("custom");
    expect(m.children[0].saved).toBe(4000);
    expect(m.educationInflation).toBe(0.03);
    expect(m.glide).toBe(false);
  });
});
describe("single-child school cost", () => {
  it("moves a lone child's own cost to the family choice without changing the result", () => {
    const child = { ...createChild(0), cost: 18000 };
    const m = migrateEducationInput({ ...educationDefaults(), children: [child] });
    expect(m.cost).toBe(18000);
    expect(m.schoolType).toBe("university-home");
    expect(m.children[0].cost).toBeNull();
  });
});
