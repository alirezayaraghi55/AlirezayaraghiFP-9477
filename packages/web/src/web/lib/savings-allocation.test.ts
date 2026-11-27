import { describe, expect, it } from "vitest";
import { savingsAllocation } from "./savings-allocation";

describe("educational savings allocation", () => {
  it("reconciles the approved $90,000/$2,000 example", () => {
    const result = savingsAllocation(90000, 2000);
    expect(result.amounts.map((a) => [a.account, a.displayed])).toEqual([
      ["RRSP", 1350],
      ["TFSA", 583],
      ["Non-registered", 67],
    ]);
    expect(result.amounts.reduce((sum, a) => sum + a.amount, 0)).toBeCloseTo(2000);
  });
  it("prioritizes TFSA below the cutoff", () => {
    expect(savingsAllocation(40000, 2000).amounts.map((a) => [a.account, a.displayed])).toEqual([
      ["TFSA", 583],
      ["RRSP", 600],
      ["Non-registered", 817],
    ]);
    expect(savingsAllocation(58000, 1000).amounts[0].account).toBe("RRSP");
  });
  it("caps annual RRSP at $33,810 and TFSA at $7,000", () => {
    const { amounts } = savingsAllocation(400000, 10000);
    expect(amounts[0].amount * 12).toBe(33810);
    expect(amounts[1].amount * 12).toBe(7000);
    expect(amounts.reduce((sum, a) => sum + a.displayed, 0)).toBe(10000);
  });
  it("handles zero savings, zero income and invalid values", () => {
    expect(savingsAllocation(90000, 0).amounts.every((a) => a.amount === 0)).toBe(true);
    expect(savingsAllocation(0, 1000).amounts.find((a) => a.account === "RRSP")?.amount).toBe(0);
    expect(savingsAllocation(NaN, -1).monthly).toBe(0);
  });
  it("keeps a contribution below room in the first account", () => {
    expect(savingsAllocation(90000, 500).amounts.map((a) => a.displayed)).toEqual([500, 0, 0]);
  });
  it("reconciles fractional totals and independent joint allocations", () => {
    for (const value of [0.1, 0.9, 1234.56, 9999.99]) {
      expect(savingsAllocation(60000, value).amounts.reduce((s, a) => s + a.displayed, 0)).toBe(
        Math.round(value),
      );
    }
    const people = [
      { income: 90000, monthly: 2000 },
      { income: 40000, monthly: 1000 },
    ];
    expect(people.map((p) => savingsAllocation(p.income, p.monthly).amounts[0].account)).toEqual([
      "RRSP",
      "TFSA",
    ]);
  });
});
