export const BASE_YEAR = 2026;
export type GovernmentFigure = { base: number; trend: number; baseYear: number };
const figure = (base: number, trend: number): GovernmentFigure => ({
  base,
  trend,
  baseYear: BASE_YEAR,
});
export const CPP_MAX_65 = figure(1507.65, 0.0327);
export const OAS_MAX_65_74 = figure(751.97, 0.0266);
export const OAS_CLAWBACK_THRESHOLD = figure(95323, 0.026);
export const YMPE = figure(74600, 0.0311);
export const RRSP_LIMIT = figure(33810, 0.0291);
export const TFSA_LIMIT = figure(7000, 0.0244);
export const RRSP_RATE = 0.18;
export const RRSP_TFSA_CUTOFF = 58000;
export const SALARY_GROWTH = 0.03;
export const INFLATION_FALLBACK = 0.02;
export const INFLATION_MIN = 0.01;
export const INFLATION_MAX = 0.03;
export const RESP_CESG_RATE = 0.2;
export const RESP_CESG_MAX_YEAR = 500;
export const RESP_CESG_LIFETIME = 7200;
export const RESP_CESG_ELIGIBLE_CONTRIB = 2500;
export const figureAt = (value: GovernmentFigure, year: number) =>
  value.base * (1 + value.trend) ** (year - value.baseYear);
export const tfsaLimitAt = (year: number) => Math.floor(figureAt(TFSA_LIMIT, year) / 500) * 500;
export const cutoffAt = (year: number, inflation: number) =>
  RRSP_TFSA_CUTOFF * (1 + inflation) ** (year - BASE_YEAR);
export const COLORS = {
  invested: "#0B2545",
  growth: "#3B82F6",
  today: "#1E4E8C",
  band: "#7DD3FC",
  cpp: "#38BDF8",
  oas: "#7DD3FC",
  pension: "#1E4E8C",
  grant: "#7DD3FC",
  provincialGrant: "#38BDF8",
  balance: "#2563EB",
  withdrawal: "#94A3B8",
};
export const BEFORE_LABEL = "All amounts shown before tax.";
export const DISCLAIMER =
  "For illustration only. Projections are estimates, are not guaranteed, and are not financial, investment or legal advice. Speak with a qualified professional before making decisions. Inflation data: Bank of Canada. Government benefit assumptions use supplied 2026 Service Canada baselines and historical growth assumptions, not a personal benefit entitlement.";
export const JOINT_NOTE =
  "Simplified: this plan assumes both partners receive their benefits for the whole period. It does not model the death of a partner or CPP survivor benefits, which would usually lower household income.";
export const EDUCATION_NOTE =
  "Grant amounts are estimates, not promises. We assume your child is eligible and that you apply. Grants already received are subtracted only if you enter them under Advanced assumptions. The Canada Learning Bond is not included.";
