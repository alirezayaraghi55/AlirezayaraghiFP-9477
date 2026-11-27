import { type Bracket, MORTGAGE_RULES as R } from "./mortgage-rules";
import { round2 } from "./mortgage-math";
import { mortgageInsurance, type Province } from "./mortgage-insurance";

/** Marginal tax across brackets (each bracket taxes the slice of price up to `upTo`). */
export function bracketTax(price: number, brackets: readonly Bracket[]) {
  let tax = 0;
  let lower = 0;
  for (const b of brackets) {
    if (price <= lower) break;
    tax += (Math.min(price, b.upTo) - lower) * b.rate;
    lower = b.upTo;
  }
  return round2(tax);
}

export const ontarioLtt = (price: number) => bracketTax(price, R.ontarioLtt);
export const torontoMltt = (price: number) => bracketTax(price, R.torontoMltt);

export type ClosingLocation = "on" | "toronto" | "other";
export type ClosingInput = {
  price: number;
  down: number;
  location: ClosingLocation;
  /** Province for "other" locations (premium tax only). */
  province: Province;
  /** Land transfer tax entered by hand for other provinces. */
  manualLtt: number;
  firstTime: boolean;
  newBuild: boolean;
  years: number;
  legal: number;
  title: number;
  inspection: number;
  appraisal: number;
  moving: number;
  /** Property tax / utility adjustments; null = one month of estimated property tax. */
  adjustments: number | null;
  builder: number;
};
export type ClosingLine = { key: string; label: string; amount: number; before?: number; rebate?: number };
export type Closing = {
  ltt: number;
  lttRebate: number;
  mltt: number;
  mlttRebate: number;
  landTransferNet: number;
  premium: number;
  premiumTax: number;
  insured: boolean;
  adjustments: number;
  fees: number;
  closingCosts: number;
  total: number;
  lines: ClosingLine[];
};

export function closingCosts(input: ClosingInput): Closing {
  const price = Math.max(0, input.price);
  const province: Province = input.location === "other" ? input.province : "ON";
  const ltt = input.location === "other" ? round2(Math.max(0, input.manualLtt)) : ontarioLtt(price);
  const lttRebate = input.location !== "other" && input.firstTime ? Math.min(ltt, R.ontarioFirstTimeRefund) : 0;
  const mltt = input.location === "toronto" ? torontoMltt(price) : 0;
  const mlttRebate = input.location === "toronto" && input.firstTime ? Math.min(mltt, R.torontoFirstTimeRebate) : 0;
  const ins = mortgageInsurance({
    price,
    down: input.down,
    years: input.years,
    firstTime: input.firstTime,
    newBuild: input.newBuild,
    province,
  });
  const adjustments = round2(input.adjustments ?? (price * R.propertyTaxRate) / 12);
  const builder = input.newBuild ? Math.max(0, input.builder) : 0;
  const lines: ClosingLine[] = [
    {
      key: "ltt",
      label: input.location === "other" ? "Land transfer tax (entered)" : "Ontario land transfer tax",
      amount: round2(ltt - lttRebate),
      before: ltt,
      rebate: lttRebate,
    },
  ];
  if (input.location === "toronto")
    lines.push({ key: "mltt", label: "Toronto municipal land transfer tax", amount: round2(mltt - mlttRebate), before: mltt, rebate: mlttRebate });
  if (ins.premiumTax > 0) lines.push({ key: "pst", label: "Sales tax on mortgage insurance", amount: ins.premiumTax });
  lines.push(
    { key: "legal", label: "Legal fees", amount: input.legal },
    { key: "title", label: "Title insurance", amount: input.title },
    { key: "inspection", label: "Home inspection", amount: input.inspection },
    { key: "appraisal", label: "Appraisal", amount: input.appraisal },
    { key: "adjustments", label: "Property tax / utility adjustments", amount: adjustments },
    { key: "moving", label: "Moving", amount: input.moving },
  );
  if (input.newBuild) lines.push({ key: "builder", label: "Builder adjustments", amount: builder });
  const fees = round2(input.legal + input.title + input.inspection + input.appraisal + input.moving + adjustments + builder);
  const landTransferNet = round2(ltt - lttRebate + mltt - mlttRebate);
  const closingCosts = round2(landTransferNet + ins.premiumTax + fees);
  return {
    ltt,
    lttRebate,
    mltt,
    mlttRebate,
    landTransferNet,
    premium: ins.premium,
    premiumTax: ins.premiumTax,
    insured: ins.insured,
    adjustments,
    fees,
    closingCosts,
    total: round2(closingCosts + Math.max(0, input.down)),
    lines,
  };
}
