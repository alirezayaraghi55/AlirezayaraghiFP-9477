import { describe, it, expect } from "vitest";
import { growthProjection, depositsInMonth, monthlyRate, type Frequency } from "./growth";
import { parseInflation } from "./inflation";
import { CPP_MAX_65, figureAt, tfsaLimitAt } from "../constants";
import {
  cppAtStart,
  cppAdjustment,
  oasResidencyRatio,
  oasAgeMultiplier,
  oasReduction,
  retirementDefaults,
  retirementProjection,
  solveExtraSavings,
  defaultPerson,
} from "./retirement";
import {
  educationDefaults,
  educationProjection,
  solveEducationMonthly,
  solveEducationReturn,
  glideRate,
  splitChildren,
  createChild,
} from "./education";
import { educationMix, conservativeMix, portfolioForReturn } from "../portfolios";
import { fetchInflation } from "../../../api/services/inflation";
const cpi = (latest: number, previous = 100) => ({
  observations: [
    { d: "2026-09-01", V41690973: { v: String(latest) } },
    { d: "2025-09-01", V41690973: { v: String(previous) } },
  ],
});
describe("Investment growth", () => {
  it("matches a start-of-month annuity to within $1", () => {
    const result = growthProjection({
      initial: 10000,
      contribution: 100,
      rate: 0.05,
      inflation: 0,
      years: 25,
      frequency: 12,
    }).at(-1)!;
    const m = monthlyRate(0.05);
    const expected = 10000 * 1.05 ** 25 + ((100 * ((1 + m) ** 300 - 1)) / m) * (1 + m);
    expect(Math.abs(result.balance - expected)).toBeLessThan(1);
  });
  it.each([52, 26, 12, 4, 1] as Frequency[])("has exactly %i annual deposits", (f) =>
    expect(
      Array.from({ length: 12 }, (_, k) => depositsInMonth(f, k + 1)).reduce((s, n) => s + n, 0),
    ).toBe(f),
  );
  it("increases second year contributions by inflation", () => {
    const p = growthProjection({
      initial: 0,
      contribution: 100,
      rate: 0,
      inflation: 0.02,
      years: 2,
      frequency: 12,
    });
    expect(p[1].totalContributed - p[0].totalContributed).toBeCloseTo(12 * 102, 8);
  });
  it("works at zero returns and zero contributions", () => {
    const p = growthProjection({
      initial: 0,
      contribution: 0,
      rate: 0,
      inflation: 0.02,
      years: 50,
      frequency: 52,
    }).at(-1)!;
    expect(p.balance).toBe(0);
  });
});
describe("Inflation and government assumptions", () => {
  it("uses a fallback when CPI fails", async () => {
    const fetcher = async () => {
      throw new Error("offline");
    };
    expect(await fetchInflation(fetcher as unknown as typeof fetch)).toEqual({
      rate: 0.02,
      headlineRate: null,
      month: null,
      source: "Bank of Canada",
      isFallback: true,
    });
  });
  it("keeps headline CPI separate from the projection ceiling", () => {
    expect(parseInflation(cpi(103.1))).toMatchObject({ headlineRate: 0.031, rate: 0.03 });
  });
  it("preserves low and negative headline CPI", () => {
    expect(parseInflation(cpi(100.4))).toMatchObject({ headlineRate: 0.004, rate: 0.01 });
    expect(parseInflation(cpi(99))).toMatchObject({ headlineRate: -0.01, rate: 0.01 });
  });
  it("retains in-range headline rounding", () => {
    expect(parseInflation(cpi(102.44))).toMatchObject({ headlineRate: 0.024, rate: 0.024 });
  });
  it("rejects a missing year-over-year comparison", () => {
    expect(() => parseInflation({ observations: [cpi(103.1).observations[0]] })).toThrow();
  });
  it("uses fallback for malformed feed responses", async () => {
    const fetcher = async () => new Response(JSON.stringify({ observations: [] }));
    expect(await fetchInflation(fetcher as typeof fetch)).toMatchObject({ headlineRate: null, rate: 0.02, isFallback: true });
  });
  it("clamps a high rate to 3%", () => expect(parseInflation(cpi(104.5)).rate).toBe(0.03));
  it("clamps a low rate to 1%", () => expect(parseInflation(cpi(100.4)).rate).toBe(0.01));
  it("rounds to one decimal percentage point", () =>
    expect(parseInflation(cpi(102.44)).rate).toBe(0.024));
  it("rejects invalid CPI data", () =>
    expect(() => parseInflation({ observations: [] })).toThrow());
  it("projects a government baseline", () => {
    expect(figureAt(CPP_MAX_65, 2026)).toBe(1507.65);
    expect(figureAt(CPP_MAX_65, 2036)).toBeCloseTo(1507.65 * 1.0327 ** 10, 8);
  });
  it("rounds future TFSA room down to $500", () => expect(tfsaLimitAt(2030) % 500).toBe(0));
});
describe("Retirement", () => {
  it("matches maximum CPP at age65 in2026", () => {
    expect(
      cppAtStart({ ...defaultPerson(), age: 65, retireAge: 65, worked: 39, income: 74600 }, 0.02),
    ).toBeCloseTo(1507.65, 8);
  });
  it("applies CPP start-age adjustments", () => {
    expect(cppAdjustment(60)).toBeCloseTo(0.64, 8);
    expect(cppAdjustment(70)).toBeCloseTo(1.42, 8);
  });
  it("proportionately adjusts CPP working years and earnings", () => {
    expect(
      cppAtStart({ ...defaultPerson(), age: 65, retireAge: 65, worked: 19.5, income: 37300 }, 0),
    ).toBeCloseTo(1507.65 * 0.25, 8);
  });
  it("applies OAS residency and age rules", () => {
    expect(oasResidencyRatio(20)).toBe(0.5);
    expect(oasResidencyRatio(9)).toBe(0);
    expect(oasResidencyRatio(45)).toBe(1);
    expect(oasAgeMultiplier(75)).toBe(1.1);
  });
  it("reduces annual OAS by15% of the excess income", () =>
    expect(oasReduction(105323, 95323, 10000)).toBe(1500));
  it("has 3% savings escalation in year2", () => {
    const input = retirementDefaults();
    input.people[0].saved = 0;
    input.pre.rate = 0;
    const point = retirementProjection(input, 0.02).points.find((p) => p.age === 42)!;
    expect(point.totalContributed).toBeCloseTo(24360, 8);
  });
  it("finds the minimum extra savings on a $10 grid", () => {
    const input = retirementDefaults();
    input.people[0].monthly = 0;
    input.people[0].saved = 0;
    input.goal = 6000;
    const extra = solveExtraSavings(input, 0.02)!;
    expect(extra).toBeGreaterThan(0);
    const updated = {
      ...input,
      people: input.people.map((p) => ({ ...p, monthly: p.monthly + extra })),
    };
    expect(retirementProjection(updated, 0.02).shortfallThroughPlan).toBeLessThan(0.001);
    updated.people[0].monthly -= 10;
    expect(retirementProjection(updated, 0.02).shortfallThroughPlan).toBeGreaterThan(0.001);
  });
  it("sums household CPP", () => {
    const input = retirementDefaults();
    input.joint = true;
    input.people = input.people.map((p) => ({
      ...p,
      age: 65,
      retireAge: 65,
      worked: 39,
      income: 74600,
      residency: 40,
    }));
    const result = retirementProjection(input, 0);
    expect(result.firstBenefits.cpp).toBeCloseTo(3015.3, 6);
  });
  it("converts spouse life expectancy to primary age", () => {
    const input = retirementDefaults();
    input.joint = true;
    input.people[0].age = 50;
    input.people[0].life = 90;
    input.people[1].age = 40;
    input.people[1].life = 100;
    const r = retirementProjection(input, 0.02);
    expect(r.plannedAge).toBe(110);
    expect(r.endAge).toBe(110);
  });
  it("judges planned horizon separately from extra years", () => {
    const input = retirementDefaults();
    input.people[0].life = 80;
    const r = retirementProjection(input, 0.02);
    expect(r.plannedAge).toBe(80);
    expect(r.endAge).toBe(95);
    expect(r.points.at(-1)!.extra).toBe(true);
    expect(r.points.find((p) => p.age === 80)!.extra).toBe(false);
  });
});
describe("Education", () => {
  it("reaches lifetime cap with about$208.33 monthly", () => {
    const input = educationDefaults();
    const child = { ...input.children[0], age: 0, monthly: 208.33 };
    const r = educationProjection(child, input, 0.02);
    expect(r.grant).toBe(7200);
    expect(r.points.find((p) => p.age === 1)!.grant).toBeCloseTo(499.992, 6);
  });
  it("awards exactly$500 with$2500 per year", () => {
    const input = educationDefaults();
    const r = educationProjection(
      { ...input.children[0], age: 0, monthly: 2500 / 12 },
      input,
      0.02,
    );
    expect(r.points.find((p) => p.age === 1)!.grant).toBeCloseTo(500, 8);
  });
  it("awards$240 for$100 monthly", () => {
    const input = educationDefaults();
    const r = educationProjection(
      { ...input.children[0], age: 17, monthly: 100, eligible16: true },
      input,
      0.02,
    );
    expect(r.grant).toBeCloseTo(240, 8);
  });
  it("has no grant withRESP off", () => {
    const input = educationDefaults();
    input.resp = false;
    expect(educationProjection(input.children[0], input, 0.02).grant).toBe(0);
  });
  it("grants only12 months at age17", () => {
    const input = educationDefaults();
    expect(
      educationProjection(
        { ...input.children[0], age: 17, monthly: 1000, eligible16: true },
        input,
        0.02,
      ).grant,
    ).toBe(500);
  });
  it("inflates school costs", () => {
    const input = educationDefaults();
    const r = educationProjection({ ...input.children[0], age: 8 }, input, 0.02);
    const at18 = r.points.find((p) => p.age === 18 && p.withdrawal > 0)!;
    expect(at18.goal).toBeCloseTo(28000 * 1.02 ** 10, 8);
    const school = r.points.filter((p) => p.withdrawal > 0 || p.shortfall > 0);
    expect(school.map((p) => p.goal)).toEqual([0, 1, 2, 3].map((k) => 28000 * 1.02 ** (10 + k)));
  });
  it("has no funding with no savings", () => {
    const input = educationDefaults();
    const child = { ...input.children[0], age: 17, monthly: 0 };
    expect(educationProjection(child, input, 0.02).funded).toBe(0);
    expect(educationMix(1).id).toBe("income");
  });
  it("finds a minimum monthly amount", () => {
    const input = educationDefaults();
    const c = input.children[0];
    const amount = solveEducationMonthly(c, input, 0.02)!;
    expect(
      educationProjection({ ...c, monthly: amount }, input, 0.02).shortfall,
    ).toBeLessThanOrEqual(1);
    expect(
      educationProjection({ ...c, monthly: amount - 1 }, input, 0.02).shortfall,
    ).toBeGreaterThan(1);
  });
  it("returns unreachable for a goal requiring more than12%", () => {
    const input = educationDefaults();
    const c = { ...input.children[0], age: 17, monthly: 1 };
    expect(solveEducationReturn(c, input, 0.02)).toBeNull();
  });
  it("does not invent a portfolio above8%", () => expect(portfolioForReturn(0.09)).toBeUndefined());
  it("glides linearly toward 3.5% over the final five years", () => {
    expect(glideRate(0.07, 8, true)).toBe(0.07);
    expect(glideRate(0.07, 5, true)).toBeCloseTo(0.07, 12);
    expect(glideRate(0.07, 2.5, true)).toBeCloseTo(0.0525, 12);
    expect(glideRate(0.07, 0, true)).toBeCloseTo(0.035, 12);
    expect(glideRate(0.03, 1, true)).toBe(0.03);
    expect(glideRate(0.07, 1, false)).toBe(0.07);
  });
  it("splits only unedited child amounts", () => {
    let children = [createChild(0), createChild(1), createChild(2)];
    children = splitChildren(children, 300);
    expect(children.map((c) => c.monthly)).toEqual([100, 100, 100]);
    children[0] = { ...children[0], monthly: 150, locked: true };
    expect(splitChildren(children, 300).map((c) => c.monthly)).toEqual([150, 75, 75]);
  });
  it("preserves locked amounts without negative contributions", () => {
    const c = [{ ...createChild(0), monthly: 300, locked: true }, createChild(1)];
    expect(splitChildren(c, 200)[1].monthly).toBe(0);
  });
  it("chooses the previous portfolio for conservative mixes", () =>
    expect(conservativeMix({ id: "balanced", rate: 0.05 }).id).toBe("income-balanced"));
});
