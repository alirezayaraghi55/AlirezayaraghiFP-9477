import { describe, expect, it } from "vitest";
import { MORTGAGE_RULES, qualifyingRate } from "./mortgage-rules";
import {
  buildSchedule,
  FREQUENCY_KEYS,
  nper,
  periodicRate,
  presentValue,
  regularPayment,
  scheduleAt,
  yearsMonths,
} from "./mortgage-math";
import { minimumDownPayment, mortgageInsurance } from "./mortgage-insurance";
import { affordability, type AffordabilityInput } from "./mortgage-affordability";
import { renewal } from "./mortgage-renewal";
import { penalty, suggestTerm, type PenaltyInput } from "./mortgage-penalty";
import { bracketTax, closingCosts, ontarioLtt, torontoMltt, type ClosingInput } from "./mortgage-closing";
import { saleProceeds } from "./mortgage-sale";

const closingBase: ClosingInput = {
  price: 600_000,
  down: 120_000,
  location: "toronto",
  province: "ON",
  manualLtt: 0,
  firstTime: false,
  newBuild: false,
  years: 25,
  legal: 2000,
  title: 300,
  inspection: 500,
  appraisal: 400,
  moving: 2000,
  adjustments: null,
  builder: 0,
};
const penaltyBase: PenaltyInput = {
  balance: 400_000,
  contractRate: 0.05,
  monthsRemaining: 30,
  type: "fixed",
  lender: "monoline",
  originalPosted: 0.0649,
  currentPosted: 0.0549,
  comparisonRate: 0.035,
  newRate: 0.035,
  switchCosts: 0,
  amortYears: 20,
};
const affordBase: AffordabilityInput = {
  income: (3350 / 0.39) * 12,
  debts: 0,
  cardBalance: 0,
  down: 200_000,
  rate: 0.045,
  years: 25,
  propertyTax: 0,
  heat: 0,
  condo: 0,
  firstTime: false,
  newBuild: false,
};

describe("acceptance tests", () => {
  it("payment: $1M, 20% down, 5%, 25 years", () => {
    const args = { principal: 800_000, annualRate: 0.05, years: 25 };
    expect(regularPayment({ ...args, frequency: "monthly" })).toBe(4652.84);
    expect(regularPayment({ ...args, frequency: "acc-bi-weekly" })).toBe(2326.42);
    expect(regularPayment({ ...args, frequency: "acc-weekly" })).toBe(1163.21);
  });

  it("renewal: $500k over 25 years, 4.6% vs 2.0%", () => {
    const now = regularPayment({ principal: 500_000, annualRate: 0.046, years: 25, frequency: "monthly" });
    expect(now).toBe(2795.23);
    const r = renewal({
      balance: 500_000,
      currentRate: 0.02,
      currentPayment: null,
      remainingYears: 25,
      frequency: "monthly",
      variableCompounding: "semi-annual",
      offers: [{ rate: 0.046, term: 5, type: "fixed", resetYears: null }],
    });
    expect(r.currentPayment).toBe(2117.26);
    expect(r.offers[0].payment).toBe(2795.23);
    expect(r.offers[0].monthlyShock).toBe(677.97);
    expect(Math.round(r.offers[0].monthlyShock)).toBe(678);
    expect(Math.round(r.offers[0].annualShock)).toBe(8136);
  });

  it("CMHC: $600k, 10% down, Ontario", () => {
    expect(minimumDownPayment(600_000)).toBe(35_000);
    const ins = mortgageInsurance({ price: 600_000, down: 60_000, years: 25, firstTime: false, newBuild: false, province: "ON" });
    expect(ins.rate).toBeCloseTo(0.031, 10);
    expect(ins.premium).toBe(16_740);
    expect(ins.premiumTax).toBe(1339.2);
  });

  it("land transfer tax on $600k", () => {
    expect(ontarioLtt(600_000)).toBe(8475);
    expect(torontoMltt(600_000)).toBe(8475);
    const c = closingCosts({ ...closingBase, firstTime: true });
    expect(c.landTransferNet).toBe(8475);
  });

  it("affordability: $3,350 P&I at 6.5% over 25 years", () => {
    expect(qualifyingRate(0.045)).toBeCloseTo(0.065, 10);
    const pv = presentValue(3350, periodicRate(0.065, 12), 300);
    expect(pv).toBeCloseTo(500_131.54, 1);
    const a = affordability(affordBase);
    expect(Math.abs(a.maxMortgage - 500_131.54)).toBeLessThan(1);
    expect(a.binding).toBe("gds");
    expect(a.insured).toBe(false);
  });

  it("penalty: fixed $400k, 5% vs 3.5%, 30 months", () => {
    const p = penalty(penaltyBase);
    expect(p.ird).toBe(15_000);
    expect(p.threeMonths).toBe(5_000);
    expect(p.penalty).toBe(15_000);
    expect(p.method).toBe("ird");
  });
});

describe("minimum down payment", () => {
  it.each([
    [499_999, 24_999.95],
    [500_000, 25_000],
    [1_499_999, 124_999.9],
    [1_500_000, 300_000],
    [0, 0],
  ])("%d → %d", (price, expected) => expect(minimumDownPayment(price)).toBe(expected));
});

describe("CMHC bands", () => {
  const rateAt = (downPct: number, years = 25) =>
    mortgageInsurance({ price: 500_000, down: 500_000 * downPct, years, firstTime: true, newBuild: false }).rate;
  it("uses the band edges", () => {
    expect(rateAt(0.2)).toBe(0);
    expect(rateAt(0.15)).toBeCloseTo(0.028, 10);
    expect(rateAt(0.1499)).toBeCloseTo(0.031, 10);
    expect(rateAt(0.1)).toBeCloseTo(0.031, 10);
    expect(rateAt(0.0999)).toBeCloseTo(0.04, 10);
    expect(rateAt(0.05)).toBeCloseTo(0.04, 10);
  });
  it("adds the 30-year surcharge and checks eligibility", () => {
    expect(rateAt(0.05, 30)).toBeCloseTo(0.042, 10);
    const ins = mortgageInsurance({ price: 500_000, down: 25_000, years: 30, firstTime: false, newBuild: false });
    expect(ins.amortIneligible).toBe(true);
    expect(mortgageInsurance({ price: 500_000, down: 25_000, years: 30, firstTime: false, newBuild: true }).amortIneligible).toBe(false);
    expect(mortgageInsurance({ price: 500_000, down: 100_000, years: 30, firstTime: false, newBuild: false }).amortIneligible).toBe(false);
  });
  it("flags a down payment below the minimum", () => {
    expect(mortgageInsurance({ price: 600_000, down: 34_999, years: 25, firstTime: false, newBuild: false }).belowMinimum).toBe(true);
    expect(mortgageInsurance({ price: 600_000, down: 35_000, years: 25, firstTime: false, newBuild: false }).belowMinimum).toBe(false);
    expect(mortgageInsurance({ price: 1_500_000, down: 299_999, years: 25, firstTime: false, newBuild: false }).belowMinimum).toBe(true);
  });
  it("applies premium tax only in ON, QC and SK", () => {
    const tax = (province: string) =>
      mortgageInsurance({ price: 600_000, down: 60_000, years: 25, firstTime: false, newBuild: false, province }).premiumTax;
    expect(tax("QC")).toBe(1506.6);
    expect(tax("SK")).toBe(1004.4);
    expect(tax("other")).toBe(0);
  });
});

describe("payment math", () => {
  it("handles every frequency", () => {
    const pay = Object.fromEntries(
      FREQUENCY_KEYS.map((f) => [f, regularPayment({ principal: 800_000, annualRate: 0.05, years: 25, frequency: f })]),
    );
    expect(pay.monthly).toBe(4652.84);
    expect(pay["semi-monthly"]).toBe(2324.03);
    expect(pay["bi-weekly"]).toBe(2145.09);
    expect(pay.weekly).toBe(1072.03);
    for (const f of FREQUENCY_KEYS) {
      const s = buildSchedule({ principal: 800_000, annualRate: 0.05, years: 25, frequency: f });
      expect(s.paidOff).toBe(true);
      const yearsTaken = s.periods / s.perYear;
      if (f.startsWith("acc")) expect(yearsTaken).toBeLessThan(23);
      else expect(Math.abs(yearsTaken - 25)).toBeLessThan(0.05);
    }
  });
  it("schedule ends exactly at zero with a trimmed final payment", () => {
    const s = buildSchedule({ principal: 800_000, annualRate: 0.05, years: 25, frequency: "monthly" });
    expect(s.periods).toBe(300);
    expect(s.balances.at(-1)).toBe(0);
    expect(Math.abs(s.totalPaid - s.totalInterest - 800_000)).toBeLessThan(0.02);
    expect(s.years).toHaveLength(25);
    const term = scheduleAt(s, 60);
    expect(term.balance).toBeGreaterThan(600_000);
    expect(term.interest).toBeGreaterThan(180_000);
  });
  it("extra payments shorten the mortgage", () => {
    const base = buildSchedule({ principal: 800_000, annualRate: 0.05, years: 25, frequency: "monthly" });
    const extra = buildSchedule({ principal: 800_000, annualRate: 0.05, years: 25, frequency: "monthly", lumpSumPct: 0.02, increasePct: 0.1 });
    expect(extra.periods).toBeLessThan(base.periods);
    expect(extra.totalInterest).toBeLessThan(base.totalInterest);
    expect(yearsMonths(base.periods - extra.periods, 12).years).toBeGreaterThan(5);
  });
  it("monthly compounding for variable", () => {
    expect(periodicRate(0.06, 12, "monthly")).toBeCloseTo(0.005, 10);
    expect(periodicRate(0.06, 12)).toBeLessThan(0.005);
  });
  it("nper returns null when interest isn't covered", () => {
    expect(nper(100, 0.01, 20_000)).toBeNull();
    expect(nper(4652.84, periodicRate(0.05, 12), 800_000)).toBeCloseTo(300, 1);
  });
});

describe("renewal options", () => {
  const input = {
    balance: 400_000,
    currentRate: 0.02,
    currentPayment: null,
    remainingYears: 20,
    frequency: "monthly" as const,
    variableCompounding: "semi-annual" as const,
    offers: [
      { rate: 0.05, term: 5, type: "fixed" as const, resetYears: null },
      { rate: 0.045, term: 3, type: "variable" as const, resetYears: null },
      { rate: 0.048, term: 5, type: "fixed" as const, resetYears: 25 },
    ],
  };
  it("picks the lowest payment and works out the options", () => {
    const r = renewal(input);
    expect(r.best?.index).toBe(2);
    expect(r.offers[0].termBalance).toBeGreaterThan(0);
    expect(r.keepPayment?.covers).toBe(true);
    expect(r.keepPayment?.years).toBeGreaterThan(20);
    expect(r.originalDatePayment).toBe(
      regularPayment({ principal: 400_000, annualRate: 0.048, years: 20, frequency: "monthly" }),
    );
  });
  it("warns when today's payment no longer covers interest", () => {
    const r = renewal({ ...input, currentPayment: 1000, offers: [input.offers[0]] });
    expect(r.keepPayment?.covers).toBe(false);
  });
  it("uses the entered payment and monthly compounding for variable", () => {
    const r = renewal({ ...input, currentPayment: 2100, variableCompounding: "monthly", offers: [input.offers[1]] });
    expect(r.currentPayment).toBe(2100);
    const semi = renewal({ ...input, currentPayment: 2100, offers: [input.offers[1]] });
    expect(r.offers[0].payment).toBeGreaterThan(semi.offers[0].payment);
  });
});

describe("penalty", () => {
  it("big bank uses posted rate minus the original discount", () => {
    const p = penalty({ ...penaltyBase, lender: "bank", originalPosted: 0.065, currentPosted: 0.0549 });
    expect(p.discount).toBeCloseTo(0.015, 10);
    expect(p.comparison).toBeCloseTo(0.0399, 10);
    expect(p.ird).toBe(10_100);
    expect(p.penalty).toBe(10_100);
  });
  it("variable is always 3 months' interest", () => {
    const p = penalty({ ...penaltyBase, type: "variable" });
    expect(p.penalty).toBe(5000);
    expect(p.method).toBe("three-months");
  });
  it("IRD never goes negative", () => {
    const p = penalty({ ...penaltyBase, comparisonRate: 0.06 });
    expect(p.ird).toBe(0);
    expect(p.penalty).toBe(5000);
  });
  it("finds the break-even month", () => {
    const p = penalty({ ...penaltyBase, comparisonRate: 0.045, newRate: 0.035 });
    expect(p.penalty).toBe(5000);
    expect(p.breakEvenMonth).not.toBeNull();
    expect(p.breakEvenMonth!).toBeGreaterThan(8);
    expect(p.breakEvenMonth!).toBeLessThan(12);
    expect(p.savingsByMonth).toHaveLength(30);
    const none = penalty(penaltyBase);
    expect(none.breakEvenMonth).toBeNull();
    expect(none.netSavings).toBeLessThan(0);
  });
  it("suggests the closest posted term", () => {
    expect(suggestTerm(30)).toBe(2);
    expect(suggestTerm(18)).toBe(1);
    expect(suggestTerm(42)).toBe(3);
    expect(suggestTerm(70)).toBe(5);
    expect(suggestTerm(100)).toBe(7);
    expect(suggestTerm(130)).toBe(10);
  });
});

describe("land transfer tax", () => {
  it("Toronto luxury brackets", () => {
    const at3m = bracketTax(3_000_000, MORTGAGE_RULES.torontoMltt);
    expect(at3m).toBe(61_475);
    expect(torontoMltt(3_500_000)).toBe(61_475 + 22_000);
    const at20m = 61_475 + 44_000 + 54_500 + 325_000 + 755_000;
    expect(torontoMltt(25_000_000)).toBe(at20m + 430_000);
    expect(ontarioLtt(3_500_000)).toBe(36_475 + 37_500);
  });
  it("caps first-time rebates at the tax", () => {
    const c = closingCosts({ ...closingBase, price: 300_000, down: 60_000, firstTime: true });
    expect(c.ltt).toBe(2975);
    expect(c.lttRebate).toBe(2975);
    expect(c.mlttRebate).toBe(2975);
    expect(c.landTransferNet).toBe(0);
    const big = closingCosts({ ...closingBase, price: 1_000_000, down: 200_000, location: "on", firstTime: true });
    expect(big.lttRebate).toBe(4000);
    expect(big.mltt).toBe(0);
  });
  it("adds the premium tax, fees and down payment", () => {
    const c = closingCosts({ ...closingBase, down: 60_000, location: "on" });
    expect(c.premiumTax).toBe(1339.2);
    expect(c.adjustments).toBe(500);
    expect(c.total).toBe(60_000 + 8475 + 1339.2 + 2000 + 300 + 500 + 400 + 2000 + 500);
    const other = closingCosts({ ...closingBase, down: 60_000, location: "other", province: "SK", manualLtt: 1200 });
    expect(other.premiumTax).toBe(1004.4);
    expect(other.ltt).toBe(1200);
  });
});

describe("affordability", () => {
  it("converges and respects the ratios", () => {
    const a = affordability({ ...affordBase, income: 150_000, debts: 600, cardBalance: 5000, propertyTax: null, heat: 150, condo: 400, down: 80_000 });
    expect(a.gds).toBeLessThanOrEqual(0.39 + 1e-6);
    expect(a.tds).toBeLessThanOrEqual(0.44 + 1e-6);
    expect(a.maxPrice).toBeGreaterThan(400_000);
    const more = affordability({ ...affordBase, income: 150_000, debts: 600, cardBalance: 5000, propertyTax: null, heat: 150, condo: 400, down: 81_000 });
    expect(more.maxPrice).toBeGreaterThanOrEqual(a.maxPrice);
  });
  it("is limited by the minimum down payment", () => {
    const a = affordability({ ...affordBase, income: 400_000, down: 30_000 });
    expect(a.maxPrice).toBe(550_000);
    expect(a.binding).toBe("down");
    expect(a.insured).toBe(true);
  });
  it("handles no income", () => {
    const a = affordability({ ...affordBase, income: 0 });
    expect(a.maxMortgage).toBe(0);
    expect(a.qualifies).toBe(false);
  });
});

describe("sale proceeds", () => {
  it("subtracts every cost", () => {
    const s = saleProceeds({ price: 1_000_000, balance: 500_000, penalty: 10_000, commission: 0.05, legal: 1500, staging: 3000, moving: 2000 });
    expect(s.commission).toBe(50_000);
    expect(s.hst).toBe(6500);
    expect(s.net).toBe(1_000_000 - 500_000 - 10_000 - 50_000 - 6500 - 1500 - 3000 - 2000);
    expect(s.steps[0].value).toBe(1_000_000);
    expect(s.steps.at(-1)!.value).toBe(s.net);
    expect(s.steps[1]).toMatchObject({ base: 500_000, value: 500_000 });
  });
});
