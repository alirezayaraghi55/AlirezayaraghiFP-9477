import { useMemo, useState } from "react";
import { RotateCcw, SlidersHorizontal } from "lucide-react";
import { ToolsLayout, SeeResults } from "../../components/tools/layout";
import {
  SliderInput,
  RiskSelector,
  ChoiceSelect,
  ResultHero,
  StatRow,
  InsightBox,
  money,
  percent,
} from "../../components/tools/controls";
import { MoneyChart, DonutCard } from "../../components/tools/charts";
import { PdfButton } from "../../components/tools/pdf";
import { growthProjection, type Frequency } from "../../lib/finance/growth";
import { balancedMix, nextPortfolio, supportsReturnBand, type Mix } from "../../lib/portfolios";
import { COLORS } from "../../lib/constants";
import { useToolsState, useDebounced } from "../../hooks/useToolsState";
import { useInflation } from "../../hooks/useInflation";
const defaults = () => ({
  initial: 10000,
  years: 25,
  mix: balancedMix,
  contribution: 100,
  frequency: 12 as Frequency,
  band: false,
});
const frequencies = [
  { value: "52", label: "Weekly (52/year)" },
  { value: "26", label: "Bi-weekly (26/year)" },
  { value: "12", label: "Monthly (12/year)" },
  { value: "4", label: "Quarterly (4/year)" },
  { value: "1", label: "Annually (1/year)" },
];
export default function Investment() {
  const [input, setInput] = useToolsState("ali-growth-v1", defaults);
  const [resetting, setResetting] = useState(false);
  const settled = useDebounced(input);
  const showBand = input.band && supportsReturnBand(input.mix);
  const inflation = useInflation();
  const args = useMemo(
    () => ({
      initial: settled.initial,
      years: settled.years,
      rate: settled.mix.rate,
      contribution: settled.contribution,
      frequency: settled.frequency,
      inflation: inflation.rate,
    }),
    [settled, inflation.rate],
  );
  const points = useMemo(() => growthProjection(args), [args]);
  const final = points.at(-1)!;
  const chartData = useMemo(() => {
    const best = showBand ? growthProjection({ ...args, rate: args.rate + 0.02 }) : [];
    const worst = showBand
      ? growthProjection({ ...args, rate: Math.max(0, args.rate - 0.02) })
      : [];
    return points.map((p, index) => ({
      ...p,
      range: showBand ? [worst[index].balance, best[index].balance] : undefined,
    }));
  }, [points, showBand, args]);
  const set = (key: keyof typeof input, value: number | boolean | Mix) =>
    setInput({ ...input, [key]: value });
  const frequencyText =
    settled.frequency === 52
      ? "week"
      : settled.frequency === 26
        ? "two weeks"
        : settled.frequency === 12
          ? "month"
          : settled.frequency === 4
            ? "quarter"
            : "year";
  const bullets = (() => {
    const extra =
      growthProjection({ ...args, contribution: args.contribution + 50 }).at(-1)!.balance -
      final.balance;
    const list = [
      `Growth makes up ${final.balance > 0 ? ((final.growth / final.balance) * 100).toFixed(0) : 0}% of your final balance — that’s compounding at work.`,
      `Adding $50 more per ${frequencyText} would add about ${money(extra)} by year ${args.years}.`,
    ];
    const next = nextPortfolio(settled.mix);
    if (next) {
      const value = growthProjection({ ...args, rate: next.rate }).at(-1)!.balance - final.balance;
      list.push(
        `Using the ${next.name} assumption (${percent(next.rate)}) changes the result by about ${money(value)}. Its assumed annual swing is ±${next.swing}%; this is a comparison, not a suitability recommendation.`,
      );
    }
    if (args.years > 5) {
      const shorter = growthProjection({ ...args, years: args.years - 5 }).at(-1)!.balance;
      list.push(
        `Waiting 5 years to start would reduce your result by about ${money(final.balance - shorter)}.`,
      );
    }
    return list.slice(0, 4);
  })();
  return (
    <ToolsLayout
      title="Investment Growth Calculator"
      subtitle="See how your money could grow over time."
    >
      <div className="calculator-layout">
        <aside className="tool-card inputs-card">
          <div className="input-card-title">
            <span className="tool-icon">
              <SlidersHorizontal size={20} />
            </span>
            <div>
              <h2>Your starting point</h2>
              <p>Adjust the numbers. Explore the possibilities.</p>
            </div>
          </div>
          <SliderInput
            label="Initial investment"
            value={input.initial}
            onChange={(v) => set("initial", v)}
            min={0}
            max={1000000}
            step={500}
            prefix="$"
            help="The amount you're starting with today."
          />
          <SliderInput
            label="Time to grow"
            value={input.years}
            onChange={(v) => set("years", Math.round(v))}
            min={1}
            max={50}
            suffix=" yrs"
            helper="Length of time, in years, that you plan to save."
          />
          <RiskSelector
            mix={input.mix}
            onChange={(mix) => set("mix", mix)}
            band={input.band}
            onBandChange={(v) => set("band", v)}
          />
          <SliderInput
            label="Additional contributions"
            value={input.contribution}
            onChange={(v) => set("contribution", v)}
            min={0}
            max={10000}
            step={25}
            prefix="$"
            help="How much you'll add on a regular schedule. We increase this amount each year by the inflation rate so your savings keep their buying power."
          />
          <ChoiceSelect
            label="Contribution frequency"
            value={String(input.frequency)}
            onChange={(v) => set("frequency", Number(v))}
            options={frequencies}
          />
          <p className="helper">
            Deposits are made at the start of each month. Weekly and bi-weekly deposits are grouped
            into months, totalling exactly 52 and 26 per year.
          </p>
        </aside>
        <section
          className="calculator-results"
          id="tool-results"
          aria-label="Investment projection results"
        >
          <div data-pdf>
            <ResultHero
              value={final.balance}
              title={`In ${settled.years} years, your projected savings will be`}
              subtitle={`That’s about ${money(final.todayDollars)} in today’s dollars, at ${percent(inflation.rate)} inflation.`}
            />
          </div>
          <div className="tool-card stats-card" data-pdf>
            <StatRow
              label="Amount invested"
              color={COLORS.invested}
              value={money(final.totalContributed)}
            />
            <StatRow
              label="Growth earned"
              color={COLORS.growth}
              value={money(final.growth)}
              sub={
                final.totalContributed > 0
                  ? `+${((final.growth / final.totalContributed) * 100).toFixed(0)}%`
                  : undefined
              }
            />
            <StatRow label="Total value" value={money(final.balance)} />
            <StatRow
              label="Value in today’s dollars"
              color={COLORS.today}
              value={money(final.todayDollars)}
            />
          </div>
          <MoneyChart
            title="Your savings, year by year"
            data={chartData}
            series={[
              {
                key: "totalContributed",
                label: "Amount invested",
                color: COLORS.invested,
                type: "bar",
                stack: "value",
              },
              { key: "growth", label: "Growth", color: COLORS.growth, type: "bar", stack: "value" },
              {
                key: "todayDollars",
                label: "Today’s dollars",
                color: COLORS.today,
                type: "line",
                dash: "5 5",
              },
            ]}
            band={showBand}
          />
          <DonutCard
            title="Where your money came from"
            total={final.balance}
            items={[
              {
                label: "Your contributions",
                value: final.totalContributed,
                color: COLORS.invested,
              },
              { label: "Investment growth", value: final.growth, color: COLORS.growth },
            ]}
          />
          <div data-pdf>
            <InsightBox bullets={bullets} />
          </div>
          <div className="tool-actions">
            <button
              className="tool-button secondary"
              type="button"
              onClick={() => {
                setInput(defaults());
                setResetting(true);
                setTimeout(() => setResetting(false), 1500);
              }}
            >
              <RotateCcw size={16} /> Reset
            </button>
            <PdfButton
              title="Investment Growth Calculator"
              summary={[
                `Initial investment: ${money(input.initial)}`,
                `Years: ${input.years}. Annual return assumption: ${percent(input.mix.rate)}. Inflation: ${percent(inflation.rate)}.`,
                `Contribution: ${money(input.contribution)} per ${frequencyText}, increased annually by inflation.`,
                `Projected value: ${money(final.balance)}. Today’s dollars: ${money(final.todayDollars)}.`,
                `Contributions: ${money(final.totalContributed)}. Growth: ${money(final.growth)}.`,
              ]}
            />
          </div>
          {resetting && (
            <output className="helper" aria-live="polite">
              Inputs reset to defaults.
            </output>
          )}
        </section>
      </div>
      <SeeResults />
    </ToolsLayout>
  );
}
