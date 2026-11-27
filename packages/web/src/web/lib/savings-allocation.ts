import { RRSP_LIMIT, RRSP_RATE, RRSP_TFSA_CUTOFF, TFSA_LIMIT } from "./constants";

export type SavingsAccount = "RRSP" | "TFSA" | "Non-registered";
export const SAVINGS_NOTE =
  "General education only, not a personal recommendation. Your actual RRSP and TFSA room is on your CRA My Account or Notice of Assessment.";

// Educational annual-room illustration only. Never used by retirementProjection.
// Actual room depends on prior-year earned income, pension adjustments, carry-forward
// and previous contributions; these inputs are intentionally not inferred here.
export function savingsAllocation(annualIncome: number, monthlySaving: number) {
  const income = Number.isFinite(annualIncome) ? Math.max(0, annualIncome) : 0;
  const monthly = Number.isFinite(monthlySaving) ? Math.max(0, monthlySaving) : 0;
  const order: SavingsAccount[] =
    income >= RRSP_TFSA_CUTOFF
      ? ["RRSP", "TFSA", "Non-registered"]
      : ["TFSA", "RRSP", "Non-registered"];
  const room = {
    RRSP: Math.min(income * RRSP_RATE, RRSP_LIMIT.base) / 12,
    TFSA: TFSA_LIMIT.base / 12,
    "Non-registered": Infinity,
  };
  let remaining = monthly;
  const amounts = order.map((account) => {
    const amount = Math.min(remaining, room[account]);
    remaining = Math.max(0, remaining - amount);
    return { account, amount, displayed: Math.floor(amount) };
  });
  // Largest-remainder rounding preserves the displayed monthly total.
  const spare = Math.round(monthly) - amounts.reduce((sum, item) => sum + item.displayed, 0);
  const ranked = amounts
    .map((item, index) => ({ index, fraction: item.amount - item.displayed }))
    .sort((a, b) => b.fraction - a.fraction || a.index - b.index);
  for (let i = 0; i < spare; i++) amounts[ranked[i].index].displayed += 1;
  return { monthly, amounts };
}
