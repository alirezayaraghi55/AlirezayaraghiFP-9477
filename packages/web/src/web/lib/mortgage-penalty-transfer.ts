/** An estimate can be handed to Sale Proceeds during the current page session. No input history is saved. */
const key = "ali-mortgage-penalty-estimate";
export const salePenaltyHref = "/tools/mortgage/sale-proceeds";
let estimate: number | null = null;

export function rememberPenalty(amount: number) {
  estimate = amount;
  try { sessionStorage.setItem(key, String(amount)); } catch { /* Still available during SPA navigation. */ }
}

export function readPenalty() {
  try {
    const stored = sessionStorage.getItem(key);
    if (stored !== null) {
      const parsed = Number(stored);
      if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 50_000_000) return parsed;
    }
  } catch { /* Storage can be unavailable. */ }
  return estimate;
}
