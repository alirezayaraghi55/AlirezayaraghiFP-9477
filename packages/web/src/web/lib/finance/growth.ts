export type Frequency = 1 | 4 | 12 | 26 | 52;
export type GrowthInput = {
  initial: number;
  contribution: number;
  rate: number;
  inflation: number;
  years: number;
  frequency: Frequency;
};
export type GrowthPoint = {
  year: number;
  totalContributed: number;
  growth: number;
  balance: number;
  todayDollars: number;
};
export const monthlyRate = (annual: number) => (1 + annual) ** (1 / 12) - 1;
export const depositsInMonth = (frequency: Frequency, month: number) =>
  frequency === 52
    ? [1, 4, 7, 10].includes(month)
      ? 5
      : 4
    : frequency === 26
      ? [1, 7].includes(month)
        ? 3
        : 2
      : frequency === 12
        ? 1
        : frequency === 4
          ? [1, 4, 7, 10].includes(month)
            ? 1
            : 0
          : month === 1
            ? 1
            : 0;
export function growthProjection(input: GrowthInput): GrowthPoint[] {
  const { initial, contribution, rate, inflation, years, frequency } = input;
  let balance = initial,
    totalContributed = initial;
  const points: GrowthPoint[] = [];
  const m = monthlyRate(rate);
  for (let y = 1; y <= years; y++) {
    for (let k = 1; k <= 12; k++) {
      const deposit = depositsInMonth(frequency, k) * contribution * (1 + inflation) ** (y - 1);
      totalContributed += deposit;
      balance = (balance + deposit) * (1 + m);
    }
    points.push({
      year: y,
      totalContributed,
      growth: balance - totalContributed,
      balance,
      todayDollars: balance / (1 + inflation) ** y,
    });
  }
  return points;
}
