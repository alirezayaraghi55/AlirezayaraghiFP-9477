import { money } from "../controls";

/** Dollars with cents ($4,652.84). */
export const cents = (v: number) => money(v, true);
/** A decimal rate with two decimals (0.05 → "5.00%"). */
export const rate2 = (v: number) => `${(v * 100).toFixed(2)}%`;
/** Signed dollars: "+$678" or "−$120". */
export const signedMoney = (v: number, withCents = false) =>
  `${v < 0 ? "−" : "+"}${money(Math.abs(v), withCents)}`;
/** "1 year" / "3 years". */
export const yearsText = (n: number) => `${n} year${n === 1 ? "" : "s"}`;
/** "1 month" / "18 months". */
export const monthsText = (n: number) => `${n} month${n === 1 ? "" : "s"}`;
