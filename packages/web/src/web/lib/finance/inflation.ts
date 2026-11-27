import { INFLATION_FALLBACK, INFLATION_MAX, INFLATION_MIN } from "../constants";
export type Inflation = {
  rate: number;
  headlineRate: number | null;
  month: string | null;
  source: "Bank of Canada";
  isFallback: boolean;
};
export const fallbackInflation = (): Inflation => ({
  rate: INFLATION_FALLBACK,
  headlineRate: null,
  month: null,
  source: "Bank of Canada",
  isFallback: true,
});
export function parseInflation(payload: unknown): Inflation {
  const data = payload as { observations?: Array<{ d: string; V41690973?: { v: string } }> };
  if (!Array.isArray(data.observations)) throw new Error("Missing observations");
  const observations = [...data.observations]
    .filter(
      (o) =>
        typeof o.d === "string" &&
        Number.isFinite(Number(o.V41690973?.v)) &&
        Number(o.V41690973?.v) > 0,
    )
    .sort((a, b) => a.d.localeCompare(b.d));
  const latest = observations.at(-1);
  if (!latest) throw new Error("No CPI");
  const year = Number(latest.d.slice(0, 4)) - 1;
  const prior = observations.find((o) => o.d === `${year}${latest.d.slice(4)}`);
  if (!prior) throw new Error("Missing 12-month comparison");
  const rounded =
    Math.round((Number(latest.V41690973!.v) / Number(prior.V41690973!.v) - 1) * 1000) / 1000;
  return {
    rate: Math.min(INFLATION_MAX, Math.max(INFLATION_MIN, rounded)),
    headlineRate: rounded,
    month: latest.d,
    source: "Bank of Canada",
    isFallback: false,
  };
}
