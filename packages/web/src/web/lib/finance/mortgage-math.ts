/** Canadian mortgage arithmetic: semi-annual compounding for fixed rates, cents-rounded payments. */
export type Frequency =
  | "monthly"
  | "semi-monthly"
  | "bi-weekly"
  | "acc-bi-weekly"
  | "weekly"
  | "acc-weekly";
export type Compounding = "semi-annual" | "monthly";

export const FREQUENCIES: Record<Frequency, { perYear: number; label: string; per: string }> = {
  monthly: { perYear: 12, label: "Monthly", per: "month" },
  "semi-monthly": { perYear: 24, label: "Semi-monthly", per: "half-month" },
  "bi-weekly": { perYear: 26, label: "Bi-weekly", per: "two weeks" },
  "acc-bi-weekly": { perYear: 26, label: "Accelerated bi-weekly", per: "two weeks" },
  weekly: { perYear: 52, label: "Weekly", per: "week" },
  "acc-weekly": { perYear: 52, label: "Accelerated weekly", per: "week" },
};
export const FREQUENCY_KEYS = Object.keys(FREQUENCIES) as Frequency[];

export const round2 = (v: number) => Math.round((v + Number.EPSILON) * 100) / 100;

/** Rate per payment period. Fixed mortgages compound semi-annually; variable can compound monthly. */
export function periodicRate(annual: number, perYear: number, compounding: Compounding = "semi-annual") {
  return compounding === "monthly"
    ? (1 + annual / 12) ** (12 / perYear) - 1
    : (1 + annual / 2) ** (2 / perYear) - 1;
}

/** Unrounded level payment that repays `principal` over `n` periods. */
export function annuityPayment(principal: number, r: number, n: number) {
  if (principal <= 0 || n <= 0) return 0;
  if (r === 0) return principal / n;
  return (principal * r) / (1 - (1 + r) ** -n);
}

/** Loan amount a level payment supports over `n` periods. */
export function presentValue(payment: number, r: number, n: number) {
  if (payment <= 0 || n <= 0) return 0;
  if (r === 0) return payment * n;
  return (payment * (1 - (1 + r) ** -n)) / r;
}

/** Periods needed to repay `principal`; null when the payment doesn't cover the interest. */
export function nper(payment: number, r: number, principal: number) {
  if (principal <= 0) return 0;
  if (payment <= 0) return null;
  if (r === 0) return principal / payment;
  if (payment <= principal * r + 1e-9) return null;
  return -Math.log(1 - (principal * r) / payment) / Math.log(1 + r);
}

export type PaymentArgs = {
  principal: number;
  annualRate: number;
  years: number;
  frequency: Frequency;
  compounding?: Compounding;
};

/** The regular payment, rounded to the cent. Accelerated = rounded monthly ÷ 2 or ÷ 4. */
export function regularPayment({ principal, annualRate, years, frequency, compounding = "semi-annual" }: PaymentArgs) {
  if (frequency === "acc-bi-weekly" || frequency === "acc-weekly") {
    const monthly = regularPayment({ principal, annualRate, years, frequency: "monthly", compounding });
    return round2(monthly / (frequency === "acc-bi-weekly" ? 2 : 4));
  }
  const perYear = FREQUENCIES[frequency].perYear;
  return round2(annuityPayment(principal, periodicRate(annualRate, perYear, compounding), Math.round(years * perYear)));
}

export type YearRow = {
  year: number;
  paid: number;
  interest: number;
  principal: number;
  prepaid: number;
  balance: number;
};
export type Schedule = {
  payment: number;
  periods: number;
  perYear: number;
  paidOff: boolean;
  totalInterest: number;
  totalPaid: number;
  years: YearRow[];
  /** Balance after each period (index 0 = opening balance). */
  balances: number[];
  /** Interest charged in each period (index 0 = first period). */
  interest: number[];
};

export type ScheduleArgs = PaymentArgs & {
  /** Override the regular payment (e.g. renewal keeping today's payment). */
  payment?: number;
  /** Lump sum paid at each anniversary, as a share of the original principal. */
  lumpSumPct?: number;
  /** Increase to the regular payment from the first payment. */
  increasePct?: number;
  /** Stop after this many periods (e.g. the end of a term). Defaults to payoff or 100 years. */
  maxPeriods?: number;
};

/** Payment-by-payment schedule: each period's interest rounded to the cent, last payment trimmed. */
export function buildSchedule(args: ScheduleArgs): Schedule {
  const { principal, annualRate, frequency, compounding = "semi-annual", lumpSumPct = 0, increasePct = 0 } = args;
  const perYear = FREQUENCIES[frequency].perYear;
  const r = periodicRate(annualRate, perYear, compounding);
  const base = args.payment ?? regularPayment(args);
  const payment = round2(base * (1 + increasePct));
  const lump = round2(principal * lumpSumPct);
  const limit = args.maxPeriods ?? perYear * 100;
  let balance = round2(principal);
  let totalInterest = 0;
  let totalPaid = 0;
  let periods = 0;
  const balances = [balance];
  const interestList: number[] = [];
  const years: YearRow[] = [];
  let row: YearRow = { year: 1, paid: 0, interest: 0, principal: 0, prepaid: 0, balance };
  while (balance > 0.004 && periods < limit) {
    const interest = round2(balance * r);
    const pay = Math.min(payment, round2(balance + interest));
    balance = round2(balance + interest - pay);
    periods += 1;
    totalInterest += interest;
    totalPaid += pay;
    row.paid += pay;
    row.interest += interest;
    row.principal += pay - interest;
    if (periods % perYear === 0 && lump > 0 && balance > 0) {
      const extra = Math.min(lump, balance);
      balance = round2(balance - extra);
      totalPaid += extra;
      row.paid += extra;
      row.prepaid += extra;
      row.principal += extra;
    }
    balances.push(balance);
    interestList.push(interest);
    if (periods % perYear === 0 || balance <= 0.004 || periods >= limit) {
      row.balance = balance;
      years.push({
        ...row,
        paid: round2(row.paid),
        interest: round2(row.interest),
        principal: round2(row.principal),
        prepaid: round2(row.prepaid),
      });
      row = { year: years.length + 1, paid: 0, interest: 0, principal: 0, prepaid: 0, balance };
    }
    if (pay <= interest && lump === 0 && args.maxPeriods === undefined) break;
  }
  return {
    payment,
    periods,
    perYear,
    paidOff: balance <= 0.004,
    totalInterest: round2(totalInterest),
    totalPaid: round2(totalPaid),
    years,
    balances,
    interest: interestList,
  };
}

/** Interest paid and balance remaining after `periods` payments of a schedule. */
export function scheduleAt(schedule: Schedule, periods: number) {
  const n = Math.min(periods, schedule.periods);
  const interest = schedule.interest.slice(0, n).reduce((a, b) => a + b, 0);
  return { interest: round2(interest), balance: schedule.balances[n] ?? 0 };
}

/** Splits a number of periods into whole years and months. */
export function yearsMonths(periods: number, perYear: number) {
  const totalMonths = Math.round((periods / perYear) * 12);
  return { years: Math.floor(totalMonths / 12), months: totalMonths % 12 };
}
export const formatYearsMonths = ({ years, months }: { years: number; months: number }) =>
  [years ? `${years} year${years === 1 ? "" : "s"}` : "", months ? `${months} month${months === 1 ? "" : "s"}` : ""]
    .filter(Boolean)
    .join(" ") || "0 months";
