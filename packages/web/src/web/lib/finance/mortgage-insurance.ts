import { MORTGAGE_RULES as R } from "./mortgage-rules";
import { round2 } from "./mortgage-math";

const EPS = 1e-9;
export type Province = "ON" | "QC" | "SK" | "other";

/** 5% of the first $500k + 10% of the rest; 20% at or above the insured price cap. */
export function minimumDownPayment(price: number) {
  if (price <= 0) return 0;
  if (price >= R.insuredPriceCap) return round2(price * R.minDown.uninsuredRate);
  const first = Math.min(price, R.minDown.firstTier) * R.minDown.firstRate;
  const rest = Math.max(0, price - R.minDown.firstTier) * R.minDown.secondRate;
  return round2(first + rest);
}

export type InsuranceArgs = {
  price: number;
  down: number;
  years: number;
  firstTime: boolean;
  newBuild: boolean;
  province?: string;
};
export type Insurance = {
  loan: number;
  ltv: number;
  insured: boolean;
  rate: number;
  premium: number;
  premiumTax: number;
  minDown: number;
  /** Down payment below the legal minimum. */
  belowMinimum: boolean;
  /** Insured mortgage with amortization over 25 years but neither first-time buyer nor new build. */
  amortIneligible: boolean;
};

/** CMHC premium on the loan by LTV band, plus the long-amortization surcharge and premium tax. */
export function mortgageInsurance({ price, down, years, firstTime, newBuild, province = "ON" }: InsuranceArgs): Insurance {
  const loan = Math.max(0, price - down);
  const ltv = price > 0 ? loan / price : 0;
  const minDown = minimumDownPayment(price);
  const belowMinimum = down + 0.005 < minDown;
  const insured = ltv > R.cmhcBands[0].maxLtv + EPS;
  const band = R.cmhcBands.find((b) => ltv <= b.maxLtv + EPS) ?? R.cmhcBands.at(-1)!;
  const surcharge = insured && years > 25 ? R.longAmortSurcharge : 0;
  const rate = insured ? band.rate + surcharge : 0;
  const premium = round2(loan * rate);
  const premiumTax = round2(premium * (R.premiumTax[province] ?? 0));
  return {
    loan,
    ltv,
    insured,
    rate,
    premium,
    premiumTax,
    minDown,
    belowMinimum,
    amortIneligible: insured && years > 25 && !firstTime && !newBuild,
  };
}
