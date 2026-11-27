import { MORTGAGE_RULES as R } from "./mortgage-rules";
import { buildSchedule, regularPayment, round2 } from "./mortgage-math";

export type LenderType = "bank" | "monoline";
export type PenaltyInput = {
  balance: number;
  contractRate: number;
  monthsRemaining: number;
  type: "fixed" | "variable";
  lender: LenderType;
  /** Big bank: posted rate when you signed. */
  originalPosted: number;
  /** Big bank: today's posted rate for the term closest to the time left. */
  currentPosted: number;
  /** Monoline: today's rate for the remaining term. */
  comparisonRate: number;
  /** The rate you'd get by breaking. */
  newRate: number;
  switchCosts: number;
  /** Remaining amortization in years, for the break-even schedules. */
  amortYears: number;
};
export type Penalty = {
  threeMonths: number;
  ird: number;
  comparison: number;
  discount: number;
  penalty: number;
  method: "ird" | "three-months";
  savings: number;
  netSavings: number;
  breakEvenMonth: number | null;
  /** Cumulative interest saved by month, for the chart. */
  savingsByMonth: { month: number; savings: number; cost: number }[];
};

/** The posted term closest to the months left; on a tie the shorter term. */
export function suggestTerm(months: number) {
  const years = months / 12;
  return R.postedTerms.reduce((best, t) => (Math.abs(t - years) < Math.abs(best - years) - 1e-9 ? t : best), R.postedTerms[0]);
}

export function penalty(input: PenaltyInput): Penalty {
  const balance = Math.max(0, input.balance);
  const months = Math.max(0, Math.round(input.monthsRemaining));
  const threeMonths = round2((balance * input.contractRate * 3) / 12);
  const discount = input.lender === "bank" ? input.originalPosted - input.contractRate : 0;
  const comparison = input.lender === "bank" ? input.currentPosted - discount : input.comparisonRate;
  const ird = round2(Math.max(0, (balance * (input.contractRate - comparison) * months) / 12));
  const useIrd = input.type === "fixed" && ird > threeMonths;
  const amount = months === 0 ? 0 : input.type === "variable" ? threeMonths : Math.max(ird, threeMonths);
  const cost = round2(amount + Math.max(0, input.switchCosts));

  // Break-even: each rate on its own payment over the remaining amortization, compared on the falling balance.
  const years = Math.max(1, input.amortYears);
  const sched = (rate: number) =>
    buildSchedule({
      principal: balance,
      annualRate: rate,
      years,
      frequency: "monthly",
      payment: regularPayment({ principal: balance, annualRate: rate, years, frequency: "monthly" }),
      maxPeriods: months,
    });
  const stay = sched(input.contractRate);
  const move = sched(input.newRate);
  let cumulative = 0;
  let breakEvenMonth: number | null = null;
  const savingsByMonth: Penalty["savingsByMonth"] = [];
  for (let m = 0; m < months; m++) {
    cumulative += (stay.interest[m] ?? 0) - (move.interest[m] ?? 0);
    if (breakEvenMonth === null && cumulative >= cost - 0.005 && cost > 0) breakEvenMonth = m + 1;
    savingsByMonth.push({ month: m + 1, savings: round2(cumulative), cost });
  }
  const savings = round2(cumulative);
  return {
    threeMonths,
    ird,
    comparison,
    discount,
    penalty: round2(amount),
    method: useIrd ? "ird" : "three-months",
    savings,
    netSavings: round2(savings - cost),
    breakEvenMonth: cost === 0 && savings > 0 ? 0 : breakEvenMonth,
    savingsByMonth,
  };
}
