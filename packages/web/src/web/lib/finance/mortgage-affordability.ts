import { MORTGAGE_RULES as R, qualifyingRate } from "./mortgage-rules";
import { periodicRate, presentValue, regularPayment, round2 } from "./mortgage-math";
import { mortgageInsurance } from "./mortgage-insurance";

export type AffordabilityInput = {
  income: number;
  debts: number;
  cardBalance: number;
  down: number;
  rate: number;
  years: number;
  /** Monthly property tax; null = 1% of the price per year. */
  propertyTax: number | null;
  heat: number;
  condo: number;
  firstTime: boolean;
  newBuild: boolean;
};
export type Binding = "gds" | "tds" | "down" | "income";

const monthlyTax = (input: AffordabilityInput, price: number) =>
  input.propertyTax ?? (price * R.propertyTaxRate) / 12;
export const monthlyDebts = (input: Pick<AffordabilityInput, "debts" | "cardBalance">) =>
  input.debts + input.cardBalance * R.cardPaymentRate;

/** Monthly housing costs other than principal and interest. */
function otherHousing(input: AffordabilityInput, price: number) {
  return monthlyTax(input, price) + input.heat + input.condo * R.condoShare;
}

/** Largest P&I allowed at a price, and which ratio limits it. */
function maxPI(input: AffordabilityInput, price: number) {
  const monthlyIncome = input.income / 12;
  const other = otherHousing(input, price);
  const gds = R.gdsLimit * monthlyIncome - other;
  const tds = R.tdsLimit * monthlyIncome - other - monthlyDebts(input);
  return { value: Math.min(gds, tds), binding: (gds <= tds ? "gds" : "tds") as Binding };
}

function check(input: AffordabilityInput, price: number) {
  const ins = mortgageInsurance({ price, down: input.down, years: input.years, firstTime: input.firstTime, newBuild: input.newBuild });
  if (ins.belowMinimum || ins.amortIneligible) return { ok: false, binding: "down" as Binding, loan: 0 };
  const loan = ins.loan + ins.premium;
  const limit = maxPI(input, price);
  if (limit.value <= 0) return { ok: loan <= 0, binding: "income" as Binding, loan };
  const r = periodicRate(qualifyingRate(input.rate), 12);
  const maxLoan = presentValue(limit.value, r, input.years * 12);
  return { ok: loan <= maxLoan + 0.005, binding: limit.binding, loan };
}

/** Feasibility falls as price rises, so bisection finds the largest qualifying price. */
function searchPrice(ok: (price: number) => boolean, lo: number, hi = 50_000_000) {
  if (!ok(lo)) return null;
  if (ok(hi)) return hi;
  for (let i = 0; i < 80 && hi - lo > 0.01; i++) {
    const mid = (lo + hi) / 2;
    if (ok(mid)) lo = mid;
    else hi = mid;
  }
  return Math.floor(lo);
}

export type Affordability = {
  maxPrice: number;
  maxMortgage: number;
  baseLoan: number;
  premium: number;
  insured: boolean;
  qualifyingRate: number;
  paymentContract: number;
  paymentQualifying: number;
  gds: number;
  tds: number;
  binding: Binding;
  propertyTax: number;
  comfortablePrice: number;
  housingAtContract: number;
  comfortShare: number;
  zone: "comfortable" | "stretch" | "maximum";
  qualifies: boolean;
};

export function affordability(input: AffordabilityInput): Affordability {
  const down = Math.max(0, input.down);
  const price = searchPrice((p) => check(input, p).ok, down) ?? down;
  const result = check(input, price);
  const next = check(input, price + 1);
  const ins = mortgageInsurance({ price, down, years: input.years, firstTime: input.firstTime, newBuild: input.newBuild });
  const loan = round2(ins.loan + ins.premium);
  const qRate = qualifyingRate(input.rate);
  const paymentContract = regularPayment({ principal: loan, annualRate: input.rate, years: input.years, frequency: "monthly" });
  const paymentQualifying = regularPayment({ principal: loan, annualRate: qRate, years: input.years, frequency: "monthly" });
  const monthlyIncome = input.income / 12;
  const other = otherHousing(input, price);
  const gds = monthlyIncome > 0 ? (paymentQualifying + other) / monthlyIncome : 0;
  const tds = monthlyIncome > 0 ? (paymentQualifying + other + monthlyDebts(input)) / monthlyIncome : 0;
  const comfortable = (p: number) => {
    if (p > price) return false;
    const i = mortgageInsurance({ price: p, down, years: input.years, firstTime: input.firstTime, newBuild: input.newBuild });
    const pi = regularPayment({ principal: i.loan + i.premium, annualRate: input.rate, years: input.years, frequency: "monthly" });
    return pi + otherHousing(input, p) <= R.comfortLimit * monthlyIncome;
  };
  const comfortablePrice = Math.min(price, searchPrice(comfortable, down, Math.max(down, price)) ?? down);
  const housingAtContract = paymentContract + other;
  const comfortShare = monthlyIncome > 0 ? housingAtContract / monthlyIncome : 0;
  const binding = result.ok && !next.ok ? next.binding : result.binding;
  const zone = comfortShare <= R.comfortLimit + 1e-9 ? "comfortable" : binding === "down" ? "stretch" : "maximum";
  return {
    maxPrice: price,
    maxMortgage: loan,
    baseLoan: ins.loan,
    premium: ins.premium,
    insured: ins.insured,
    qualifyingRate: qRate,
    paymentContract,
    paymentQualifying,
    gds,
    tds,
    binding: result.ok && !next.ok ? next.binding : result.binding,
    propertyTax: round2(monthlyTax(input, price)),
    comfortablePrice,
    housingAtContract,
    comfortShare,
    zone,
    qualifies: loan > 0,
  };
}
