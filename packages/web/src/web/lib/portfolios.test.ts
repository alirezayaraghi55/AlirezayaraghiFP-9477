import { describe, expect, it } from "vitest";
import {
  portfolios,
  conservativeMix,
  nextPortfolio,
  portfolioForReturn,
  educationMix,
  supportsReturnBand,
  scenarioMix,
} from "./portfolios";

describe("investment types", () => {
  it("adds Savings / GIC first with a fixed 2% return and no swing", () => {
    expect(portfolios[0]).toMatchObject({
      id: "savings",
      name: "Savings / GIC",
      risk: "Very low",
      rate: 0.02,
      swing: 0,
    });
    expect(portfolios.map((p) => p.rate)).toEqual([
      0.02, 0.03, 0.04, 0.05, 0.06, 0.065, 0.07, 0.08,
    ]);
    expect(supportsReturnBand(portfolios[0])).toBe(false);
    expect(scenarioMix(portfolios[0], 0.02).rate).toBe(0.02);
    expect(scenarioMix(portfolios[0], -0.02).rate).toBe(0.02);
  });
  it("keeps market and custom bands available", () => {
    expect(supportsReturnBand({ id: "custom", rate: 0.04 })).toBe(true);
    expect(supportsReturnBand({ id: "balanced", rate: 0.05 })).toBe(true);
  });
  it("steps from Savings to Income and skips custom and aggressive insights", () => {
    expect(nextPortfolio({ id: "savings", rate: 0.02 })?.id).toBe("income");
    expect(nextPortfolio({ id: "custom", rate: 0.06 })).toBeUndefined();
    expect(nextPortfolio({ id: "aggressive", rate: 0.08 })).toBeUndefined();
  });
  it("steps Income down to Savings and applies the 2% custom floor", () => {
    expect(conservativeMix({ id: "income", rate: 0.03 }).id).toBe("savings");
    expect(conservativeMix({ id: "savings", rate: 0.02 }).rate).toBe(0.02);
    expect(conservativeMix({ id: "custom", rate: 0.025 }).rate).toBe(0.02);
    expect(conservativeMix({ id: "custom", rate: 0.07 }).rate).toBeCloseTo(0.06);
  });
  it("matches required returns from Savings without changing education defaults", () => {
    expect(portfolioForReturn(0.015)?.id).toBe("savings");
    expect(portfolioForReturn(0.02)?.id).toBe("savings");
    expect(portfolioForReturn(0.021)?.id).toBe("income");
    expect(portfolioForReturn(0.081)).toBeUndefined();
    expect([14, 10, 4, 1].map((years) => educationMix(years).id)).toEqual([
      "growth",
      "balanced",
      "income-balanced",
      "income",
    ]);
  });
});
