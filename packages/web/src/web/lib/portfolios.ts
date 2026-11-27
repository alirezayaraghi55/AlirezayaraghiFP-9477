export const portfolios = [
  {
    id: "savings",
    name: "Savings / GIC",
    risk: "Very low",
    rate: 0.02,
    swing: 0,
    type: "Savings or guaranteed investment certificate",
  },
  {
    id: "income",
    name: "Income portfolio",
    risk: "Low",
    rate: 0.03,
    swing: 4,
    type: "Income-focused mix",
  },
  {
    id: "income-balanced",
    name: "Income & balanced",
    risk: "Low–Medium",
    rate: 0.04,
    swing: 6,
    type: "Income and growth mix",
  },
  {
    id: "balanced",
    name: "Balanced",
    risk: "Medium",
    rate: 0.05,
    swing: 9,
    type: "Balanced investment mix",
  },
  {
    id: "canadian",
    name: "All-Canadian equity",
    risk: "Medium",
    rate: 0.06,
    swing: 14,
    type: "Canadian equities",
  },
  { id: "us", name: "All-US equity", risk: "Medium", rate: 0.065, swing: 15, type: "US equities" },
  {
    id: "growth",
    name: "Growth",
    risk: "Medium–High",
    rate: 0.07,
    swing: 13,
    type: "Growth-focused mix",
  },
  {
    id: "aggressive",
    name: "Aggressive growth",
    risk: "High",
    rate: 0.08,
    swing: 17,
    type: "Aggressive growth mix",
  },
] as const;
export type PortfolioId = (typeof portfolios)[number]["id"] | "custom";
export type Mix = { id: PortfolioId; rate: number };
export const balancedMix: Mix = { id: "balanced", rate: 0.05 };
export const conservativeMix = (mix: Mix): Mix => {
  const index = portfolios.findIndex((p) => p.id === mix.id);
  return index < 0
    ? { id: "custom", rate: Math.max(mix.rate - 0.01, 0.02) }
    : { ...portfolios[Math.max(0, index - 1)] };
};
export const educationMix = (years: number): Mix => {
  const p = portfolios.find(
    (p) =>
      p.id ===
      (years >= 13
        ? "growth"
        : years >= 6
          ? "balanced"
          : years >= 3
            ? "income-balanced"
            : "income"),
  )!;
  return { id: p.id, rate: p.rate };
};
export const portfolioForReturn = (rate: number) => portfolios.find((p) => p.rate + 1e-8 >= rate);
export const nextPortfolio = (mix: Mix) => {
  const index = portfolios.findIndex((p) => p.id === mix.id);
  return index >= 0 && index < portfolios.length - 1 ? portfolios[index + 1] : undefined;
};
export const PORTFOLIO_HELP =
  "Pick the type of investment closest to what you hold or plan to hold. Each one uses a long-term average return before tax and fees. Higher returns usually come with bigger ups and downs.";
export const supportsReturnBand = (mix: Mix) => mix.id !== "savings";
export const scenarioMix = (mix: Mix, delta: number): Mix =>
  mix.id === "savings"
    ? { id: "savings", rate: 0.02 }
    : { ...mix, rate: Math.max(0, mix.rate + delta) };
