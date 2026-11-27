import { MORTGAGE_RULES as R } from "./mortgage-rules";
import { round2 } from "./mortgage-math";

export type SaleInput = {
  price: number;
  balance: number;
  penalty: number;
  /** Commission as a share of the sale price, before HST. */
  commission: number;
  legal: number;
  staging: number;
  moving: number;
};
export type WaterfallStep = { key: string; label: string; amount: number; base: number; value: number; kind: "start" | "cost" | "end" };
export type Sale = {
  commission: number;
  hst: number;
  costs: number;
  net: number;
  steps: WaterfallStep[];
};

export function saleProceeds(input: SaleInput): Sale {
  const price = Math.max(0, input.price);
  const commission = round2(price * Math.max(0, input.commission));
  const hst = round2(commission * R.sale.hst);
  const items = [
    { key: "balance", label: "Mortgage payout", amount: Math.max(0, input.balance) },
    { key: "penalty", label: "Penalty", amount: Math.max(0, input.penalty) },
    { key: "commission", label: "Commission", amount: commission },
    { key: "hst", label: "HST on commission", amount: hst },
    { key: "legal", label: "Legal", amount: Math.max(0, input.legal) },
    { key: "staging", label: "Staging & repairs", amount: Math.max(0, input.staging) },
    { key: "moving", label: "Moving", amount: Math.max(0, input.moving) },
  ];
  const costs = round2(items.reduce((a, b) => a + b.amount, 0));
  const net = round2(price - costs);
  // Waterfall: each cost bar floats from the running total down by its amount.
  const steps: WaterfallStep[] = [{ key: "price", label: "Sale price", amount: price, base: 0, value: price, kind: "start" }];
  let running = price;
  for (const item of items) {
    const top = running;
    running = round2(running - item.amount);
    const low = Math.max(0, Math.min(top, running));
    const high = Math.max(0, Math.max(top, running));
    steps.push({ ...item, base: low, value: round2(high - low), kind: "cost" });
  }
  steps.push({ key: "net", label: "Cash in hand", amount: net, base: 0, value: Math.max(0, net), kind: "end" });
  return { commission, hst, costs, net, steps };
}
