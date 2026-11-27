import {
  buildSchedule,
  type Compounding,
  FREQUENCIES,
  type Frequency,
  nper,
  periodicRate,
  regularPayment,
  round2,
  scheduleAt,
} from "./mortgage-math";

export type RateType = "fixed" | "variable";
export type RenewalOffer = {
  rate: number;
  /** Term in years. */
  term: number;
  type: RateType;
  /** Reset the amortization to this many years; null keeps the remaining amortization. */
  resetYears: number | null;
};
export type RenewalInput = {
  balance: number;
  currentRate: number;
  /** Current payment at the chosen frequency; null = worked out from balance, rate and amortization. */
  currentPayment: number | null;
  remainingYears: number;
  frequency: Frequency;
  /** Compounding for variable offers. Fixed offers always compound semi-annually. */
  variableCompounding: Compounding;
  offers: RenewalOffer[];
};
export type OfferResult = RenewalOffer & {
  index: number;
  years: number;
  payment: number;
  /** Change per payment period. */
  diff: number;
  monthlyShock: number;
  annualShock: number;
  termInterest: number;
  termBalance: number;
};
export type Renewal = {
  currentPayment: number;
  currentComputed: boolean;
  perYear: number;
  offers: OfferResult[];
  best: OfferResult | null;
  /** Keep today's payment at the best offer: years needed, or null when it no longer covers interest. */
  keepPayment: { periods: number | null; years: number | null; covers: boolean } | null;
  /** Payment needed at the best offer to finish by the original date. */
  originalDatePayment: number | null;
};

const compoundingFor = (type: RateType, variable: Compounding): Compounding =>
  type === "variable" ? variable : "semi-annual";

export function renewal(input: RenewalInput): Renewal {
  const { balance, frequency, remainingYears } = input;
  const perYear = FREQUENCIES[frequency].perYear;
  const computed = regularPayment({
    principal: balance,
    annualRate: input.currentRate,
    years: remainingYears,
    frequency,
  });
  const currentPayment = input.currentPayment && input.currentPayment > 0 ? round2(input.currentPayment) : computed;

  const offers = input.offers.map((offer, index): OfferResult => {
    const years = offer.resetYears ?? remainingYears;
    const compounding = compoundingFor(offer.type, input.variableCompounding);
    const payment = regularPayment({ principal: balance, annualRate: offer.rate, years, frequency, compounding });
    const schedule = buildSchedule({
      principal: balance,
      annualRate: offer.rate,
      years,
      frequency,
      compounding,
      payment,
      maxPeriods: Math.round(offer.term * perYear),
    });
    const atTerm = scheduleAt(schedule, Math.round(offer.term * perYear));
    const diff = round2(payment - currentPayment);
    return {
      ...offer,
      index,
      years,
      payment,
      diff,
      monthlyShock: round2((diff * perYear) / 12),
      annualShock: round2(diff * perYear),
      termInterest: atTerm.interest,
      termBalance: atTerm.balance,
    };
  });

  const best = offers.length ? offers.reduce((a, b) => (b.payment < a.payment ? b : a)) : null;
  let keepPayment: Renewal["keepPayment"] = null;
  let originalDatePayment: number | null = null;
  if (best) {
    const r = periodicRate(best.rate, perYear, compoundingFor(best.type, input.variableCompounding));
    const n = nper(currentPayment, r, balance);
    keepPayment = { periods: n, years: n === null ? null : n / perYear, covers: n !== null };
    originalDatePayment = regularPayment({
      principal: balance,
      annualRate: best.rate,
      years: remainingYears,
      frequency,
      compounding: compoundingFor(best.type, input.variableCompounding),
    });
  }
  return { currentPayment, currentComputed: currentPayment === computed && !input.currentPayment, perYear, offers, best, keepPayment, originalDatePayment };
}
