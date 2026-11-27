import { useMemo } from "react";
import { Check, ChevronDown, Sparkles } from "lucide-react";
import { SliderInput, RiskSelector, InfoPopover, money, percent } from "./controls";
import { MoneyChart } from "./charts";
import { avatarColors } from "./education-fields";
import {
  educationProjection,
  educationRisk,
  educationScenarios,
  grantOptimizer,
  solveEducationMonthly,
  solveEducationReturn,
  type Child,
  type EducationInput,
  type EducationResult,
} from "../../lib/finance/education";
import { educationMix, portfolioForReturn, portfolios, supportsReturnBand } from "../../lib/portfolios";
import { BASE_YEAR, COLORS, EDUCATION_NOTE } from "../../lib/constants";

type Row = { label: string; value: number; sign?: "+" | "−" | "="; color?: string; sub?: string };
function Equation({ rows, caption }: { rows: Row[]; caption: string }) {
  return (
    <table className="education-equation">
      <caption>{caption}</caption>
      <tbody>
        {rows.map((row) => (
          <tr key={row.label} className={row.sign === "=" ? "total" : undefined}>
            <th scope="row">
              <span className="equation-sign" aria-hidden="true">
                {row.sign ?? ""}
              </span>
              {row.color && <span className="stat-square" style={{ background: row.color }} />}
              <span>
                {row.label}
                {row.sub && <small>{row.sub}</small>}
              </span>
            </th>
            <td>{money(row.value)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
export function coverageLabel(funded: number) {
  return funded >= 99.95 ? "Fully funded" : funded >= 60 ? "Partly funded" : "Under-funded";
}
export function EducationChildResult({
  child,
  index,
  input,
  inflation,
  multiple,
  onChange,
}: {
  child: Child;
  index: number;
  input: EducationInput;
  inflation: number;
  multiple: boolean;
  onChange: (v: Partial<Child>) => void;
}) {
  const name = child.name || `Child ${index + 1}`;
  const today = input.dollarView === "today";
  const showScenarios = input.band && supportsReturnBand(child.mix);
  const result = useMemo(() => educationProjection(child, input, inflation), [child, input, inflation]);
  const scenarios = useMemo(
    () => (showScenarios ? educationScenarios(child, input, inflation) : null),
    [child, input, inflation, showScenarios],
  );
  const optimizer = useMemo(() => grantOptimizer(child, input, inflation), [child, input, inflation]);
  const ordinary = useMemo(() => ({ ...input, catchUp: false }), [input]);
  const needed = useMemo(() => solveEducationMonthly(child, ordinary, inflation), [child, ordinary, inflation]);
  const rate = useMemo(() => solveEducationReturn(child, input, inflation), [child, input, inflation]);
  const years = Math.max(0, 18 - child.age);
  const deflate = (value: number, year: number) => (today ? value / (1 + inflation) ** (year - BASE_YEAR) : value);
  const surplusToday = result.surplus / (1 + inflation) ** (years + 3);
  const gapOf = (r: EducationResult) => (today ? r.shortfallToday : r.shortfall);
  const leftOf = (r: EducationResult) => (today ? r.surplus / (1 + inflation) ** (years + 3) : r.surplus);
  const data = useMemo(() => {
    return result.points
      .filter((p, i) => !(p.age === 18 && p.withdrawal === 0 && i < result.points.length - 1))
      .map((p) => {
        const at = result.points.indexOf(p);
        const saving = p.age === 18 ? result.points[at - 1] : p;
        const scale = (value: number) => deflate(value, p.year);
        const point = {
          age: p.age,
          year: p.year,
          balance: scale(p.balance),
          invested: p.age <= 18 ? scale(saving.initial + saving.contributions) : 0,
          growth: p.age <= 18 ? scale(saving.growth) : 0,
          grant: p.age <= 18 ? scale(saving.grant) : 0,
          provincialGrant: p.age <= 18 ? scale(saving.provincialGrant) : 0,
          withdrawal: scale(p.withdrawal),
          remaining: p.age >= 18 ? scale(p.balance) : null,
          costGoal: p.age <= 18 ? (today ? result.neededToday : result.needed) : null,
          range: scenarios ? [scale(scenarios[0].points[at].balance), scale(scenarios[2].points[at].balance)] : undefined,
        };
        return today ? point : { ...point, todayDollars: p.todayDollars };
      });
    // deflate depends only on today/inflation, both listed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result, scenarios, today, inflation]);
  const heat = useMemo(
    () =>
      [50, 100, 150, 200, 250, 300, 400, 500].map((monthly) => ({
        monthly,
        values: [0.03, 0.04, 0.05, 0.06, 0.07, 0.08].map((r) => ({
          rate: r,
          funded: educationProjection({ ...child, monthly, mix: { id: "custom", rate: r } }, input, inflation).funded,
        })),
      })),
    [child, input, inflation],
  );
  const hasProvincial = input.resp && (input.province === "BC" || input.province === "QC");
  const gap = result.shortfall > 0.001;
  const rows: Row[] = today
    ? [
        { label: "School costs, 4 years", value: result.neededToday, sub: "In today’s dollars" },
        {
          label: "Paid from savings",
          value: result.paidToday,
          sign: "−",
          sub: "Each payment converted to today’s dollars",
        },
        gap
          ? { label: "Gap", value: result.shortfallToday, sign: "=" }
          : { label: "Gap", value: 0, sign: "=", sub: "Fully covered" },
      ]
    : [
        { label: "Already saved", value: child.saved, color: COLORS.invested },
        {
          label: "New contributions",
          value: result.contributions,
          sign: "+",
          color: COLORS.invested,
          sub:
            result.nonRespContributions > 0.5
              ? `${money(result.nonRespContributions)} of this is saved outside the RESP, with no grant`
              : undefined,
        },
        ...(input.resp
          ? [{ label: "Federal grant (CESG)", value: result.grant, sign: "+" as const, color: COLORS.grant }]
          : []),
        ...(hasProvincial
          ? [
              {
                label: input.province === "BC" ? "BC grant" : "Quebec incentive (QESI)",
                value: result.provincialGrant,
                sign: "+" as const,
                color: COLORS.provincialGrant,
              },
            ]
          : []),
        { label: "Growth before school", value: result.growth, sign: "+", color: COLORS.growth },
        { label: "Savings at 18", value: result.savingsAt18, sign: "=" },
        { label: "Growth during school years", value: result.schoolGrowth, sign: "+" },
        { label: "School costs, 4 years", value: result.needed, sign: "−", sub: "Each year’s cost when paid" },
        gap
          ? { label: "Gap", value: result.shortfall, sign: "=" }
          : { label: "Left over after school", value: result.surplus, sign: "=" },
      ];
  const matches = rate !== null ? portfolioForReturn(rate) : undefined;
  const suggested = portfolios.find((p) => p.id === educationMix(18 - child.age).id)!;
  const returnText =
    rate === null
      ? "Not reachable with this monthly amount. Try saving more."
      : rate === 0
        ? "Fully funded even with no growth."
        : rate > 0.08
          ? `${percent(rate)} needed. No listed investment type assumes this much. Consider saving more, starting earlier or a lower cost.`
          : `${percent(rate)}, similar to ${matches?.name} (${matches?.risk} risk)`;
  const unit = today ? "Today’s dollars" : "Future dollars, when paid";
  return (
    <article className="education-child-result" id={`result-${child.id}`}>
      <div className="tool-card child-summary" data-pdf>
        <div className="child-result-header">
          <span className="child-avatar" style={{ background: avatarColors[index] }}>
            {name[0].toUpperCase()}
          </span>
          <div>
            <h2>{name}</h2>
            <p>
              Age {child.age} · school starts in {result.startYear}
            </p>
          </div>
        </div>
        <div className="child-summary-grid">
          <div
            className={`funding-ring ${result.funded >= 99.95 ? "full" : result.funded >= 60 ? "partial" : "under"}`}
            style={{ "--funded": `${result.funded}%` } as React.CSSProperties}
          >
            <svg className="funding-ring-svg" viewBox="0 0 120 120" aria-hidden="true">
              <defs>
                <linearGradient id={`funding-${child.id}`} x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#2563EB" />
                  <stop offset="100%" stopColor="#38BDF8" />
                </linearGradient>
              </defs>
              <circle cx="60" cy="60" r="54" fill="none" stroke="#E0F2FE" strokeWidth="12" />
              <circle
                cx="60"
                cy="60"
                r="54"
                fill="none"
                stroke={
                  result.funded >= 99.95
                    ? `url(#funding-${child.id})`
                    : result.funded >= 60
                      ? "#3B82F6"
                      : "#B42318"
                }
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 54}
                strokeDashoffset={2 * Math.PI * 54 * (1 - Math.min(100, Math.max(0, result.funded)) / 100)}
                transform="rotate(-90 60 60)"
              />
            </svg>
            <div>
              <strong>{Math.floor(result.funded)}%</strong>
              <small>{coverageLabel(result.funded)}</small>
              {result.funded >= 99.95 && <Check size={17} />}
            </div>
          </div>
          <div>
            <Equation
              rows={rows}
              caption={today ? "How the plan adds up · today’s dollars" : "How the plan adds up · future dollars"}
            />
            {!today && !gap && (
              <p className="helper">Left over is about {money(surplusToday)} in today’s dollars.</p>
            )}
            {today && !gap && (
              <p className="helper">About {money(surplusToday)} is left over after school, in today’s dollars.</p>
            )}
            {input.resp && (
              <div className="helper grant-line-note">
                Grants assume eligibility <InfoPopover text={EDUCATION_NOTE} label="About grant estimates" />
              </div>
            )}
          </div>
        </div>
        {optimizer && (
          <p className="grant-optimizer">
            <Sparkles size={18} aria-hidden="true" />
            <span>
              Saving about <strong>{money(optimizer.monthly)} more a month</strong> (to{" "}
              {money(2500 / 12, true)}) could add about <strong>{money(optimizer.grant)}</strong> in
              federal grants, if eligible.
            </span>
          </p>
        )}
      </div>
      {scenarios && (
        <div className="tool-card education-scenarios" data-pdf>
          <h3>If markets are tough, typical or strong</h3>
          <ul>
            {scenarios.map((scenario, k) => (
              <li key={k} className={k === 1 ? "typical" : undefined}>
                <span>{["Tough market", "Typical", "Strong market"][k]}</span>
                <small>
                  {k === 1 ? `${percent(child.mix.rate)} return` : `Return ${k === 0 ? "2% lower" : "2% higher"}`}
                </small>
                <strong>{Math.floor(scenario.funded)}% covered</strong>
                <small>
                  {gapOf(scenario) > 0.5 ? `Gap ${money(gapOf(scenario))}` : `Left over ${money(leftOf(scenario))}`}
                </small>
              </li>
            ))}
          </ul>
          <p className="helper">
            Scenarios, not probabilities. Each one reruns the whole plan, including risk reduction,
            grants and school withdrawals. {unit}.
          </p>
        </div>
      )}
      <MoneyChart
        title={`${name}: saving and school years`}
        data={data}
        xKey="age"
        band={Boolean(scenarios)}
        bandLabel="Tough to strong market"
        bandColumns={["Tough market balance", "Strong market balance"]}
        unitLabel={today ? "Today’s dollars · CAD" : "Future dollars · CAD"}
        shade={gap ? { from: 18, to: 21, label: "Not fully covered" } : undefined}
        series={[
          { key: "invested", label: "Saved + contributions", color: COLORS.invested, type: "bar", stack: "savings" },
          { key: "growth", label: "Growth", color: COLORS.growth, type: "bar", stack: "savings" },
          ...(input.resp
            ? [{ key: "grant", label: "Federal grant", color: COLORS.grant, type: "bar" as const, stack: "savings", striped: true }]
            : []),
          ...(hasProvincial
            ? [{ key: "provincialGrant", label: input.province === "BC" ? "BC grant" : "Quebec incentive", color: COLORS.provincialGrant, type: "bar" as const, stack: "savings" }]
            : []),
          { key: "withdrawal", label: "Paid for school", color: COLORS.withdrawal, type: "bar" },
          { key: "remaining", label: "Balance left", color: COLORS.balance, type: "line" },
          { key: "costGoal", label: "Total school cost", color: COLORS.invested, type: "line", dash: "5 5" },
        ]}
      />
      <p className="helper">
        {today
          ? "Each year is shown in today’s dollars, so amounts can be compared with today’s prices."
          : "Each year is shown in the dollars of that year. School costs rise every year, so the four payments differ."}{" "}
        At 18 the bars show savings before the first payment; the line shows the balance after it.
      </p>
      <details className="tool-card education-play">
        <summary>
          Play with the numbers <ChevronDown size={18} />
        </summary>
        <div className="play-sliders">
          <SliderInput
            label={`Monthly saving for ${name}`}
            value={child.monthly}
            min={0}
            max={5000}
            step={5}
            prefix="$"
            onChange={(monthly) => onChange(multiple ? { monthly, locked: true } : { monthly })}
          />
          <RiskSelector
            mix={child.mix}
            onChange={(mix) => onChange({ mix, manualMix: true })}
            riskNote={`${educationRisk(child.mix)} This is an illustration, not the worst possible loss.`}
          />
        </div>
        <p className="solver-value">
          Monthly saving needed at {percent(child.mix.rate)}:{" "}
          <strong>{needed === null ? "More than $10,000/month" : `${money(needed)}/month`}</strong>
          <small>Uses the ordinary $500-a-year grant limit.</small>
        </p>
        <p className="solver-value">
          Return needed at {money(child.monthly)}/month: <strong>{returnText}</strong>
        </p>
        <p className="helper">
          Suggested mix for {years} years to go: {suggested.name}, {percent(suggested.rate)} assumed
          return, {suggested.risk} risk. This is an illustration, not a recommendation.
        </p>
        <div className="heatmap-wrap">
          <table className="heatmap">
            <caption>Share of school costs covered. Select a cell to use its saving and return.</caption>
            <thead>
              <tr>
                <th>Monthly</th>
                {[3, 4, 5, 6, 7, 8].map((r) => (
                  <th key={r}>{r}%</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {heat.map((row) => (
                <tr key={row.monthly}>
                  <th scope="row">${row.monthly}</th>
                  {row.values.map((cell) => (
                    <td key={cell.rate}>
                      <button
                        type="button"
                        aria-label={`${money(row.monthly)} monthly, ${percent(cell.rate)} return, ${Math.floor(cell.funded)}% covered`}
                        className={`heat-cell ${cell.funded >= 99.95 ? "funded" : cell.funded >= 80 ? "near" : cell.funded >= 60 ? "middle" : "low"} ${Math.abs(child.monthly - row.monthly) < 0.01 && Math.abs(child.mix.rate - cell.rate) < 0.00001 ? "current" : ""}`}
                        onClick={() =>
                          onChange({
                            monthly: row.monthly,
                            ...(multiple ? { locked: true } : {}),
                            mix: { id: "custom", rate: cell.rate },
                            manualMix: true,
                          })
                        }
                      >
                        {Math.floor(cell.funded)}%
                      </button>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </article>
  );
}
