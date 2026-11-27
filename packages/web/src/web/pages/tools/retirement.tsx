import { useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  Check,
  ArrowRight,
  ArrowLeft,
  PiggyBank,
  Landmark,
  Briefcase,
  TriangleAlert,
  RotateCcw,
} from "lucide-react";
import { ToolsLayout, SeeResults } from "../../components/tools/layout";
import {
  RetirementFields,
  RetirementReview,
  stepNames,
} from "../../components/tools/retirement-fields";
import {
  KpiCard,
  InsightBox,
  Toggle,
  SliderInput,
  RiskSelector,
  money,
  percent,
} from "../../components/tools/controls";
import { MoneyChart, DonutCard } from "../../components/tools/charts";
import { PdfButton } from "../../components/tools/pdf";
import { SavingsBuckets } from "../../components/tools/savings-buckets";
import {
  retirementDefaults,
  retirementProjection,
  solveExtraSavings,
  solveRetireLater,
} from "../../lib/finance/retirement";
import {
  nextPortfolio,
  conservativeMix,
  scenarioMix,
  supportsReturnBand,
} from "../../lib/portfolios";
import { BEFORE_LABEL, COLORS, JOINT_NOTE } from "../../lib/constants";
import { useInflation } from "../../hooks/useInflation";
import { useToolsState, useDebounced } from "../../hooks/useToolsState";
export default function Retirement() {
  const [input, setInput] = useToolsState("ali-retirement-v1", retirementDefaults);
  const [completed, setCompleted] = useToolsState("ali-retirement-completed", () => false);
  const [step, setStep] = useState(0);
  const [wizard, setWizard] = useState(!completed);
  const [band, setBand] = useState(false);
  const canShowBand = supportsReturnBand(input.pre) || supportsReturnBand(input.post);
  const showBand = band && canShowBand;
  const [confirmReset, setConfirmReset] = useState(false);
  const [baseline, setBaseline] = useState(input);
  const reduced = useReducedMotion();
  const inflation = useInflation();
  const people = input.people.slice(0, input.joint ? 2 : 1);
  const valid = people.every((p) => p.retireAge > p.age);
  const settled = useDebounced(valid ? input : retirementDefaults());
  const result = useMemo(
    () => retirementProjection(settled, inflation.rate),
    [settled, inflation.rate],
  );
  const gap = result.shortfallThroughPlan > 0.001;
  const solvers = useMemo(
    () =>
      gap
        ? {
            extra: solveExtraSavings(settled, inflation.rate),
            later: solveRetireLater(settled, inflation.rate),
          }
        : { extra: 0, later: 0 },
    [gap, settled, inflation.rate],
  );
  const points = useMemo(() => {
    const best = showBand
      ? retirementProjection(
          {
            ...settled,
            pre: scenarioMix(settled.pre, 0.02),
            post: scenarioMix(settled.post, 0.02),
          },
          inflation.rate,
        ).points
      : [];
    const worst = showBand
      ? retirementProjection(
          {
            ...settled,
            pre: scenarioMix(settled.pre, -0.02),
            post: scenarioMix(settled.post, -0.02),
          },
          inflation.rate,
        ).points
      : [];
    return result.points.map((p, index) => ({
      ...p,
      preContributions: p.retired ? null : p.totalContributed,
      preGrowth: p.retired ? null : p.growth,
      retirementBalance: p.retired ? p.balance : null,
      range: showBand ? [worst[index].balance, best[index].balance] : undefined,
    }));
  }, [result, showBand, settled, inflation.rate]);
  const incomePoints = result.points.map((p) => ({
    ...p,
    goal: p.retired ? p.goal : null,
    todayDollars:
      (p.cpp + p.oas + p.pension + p.withdrawal) /
      (1 + inflation.rate) ** (p.age - input.people[0].age),
  }));
  const first = result.firstBenefits;
  const discount = (1 + inflation.rate) ** result.firstRetirementYears;
  const totalIncome = first.cpp + first.oas + first.pension + first.withdrawal;
  const bullets = (() => {
    const list = [
      `Government benefits (CPP + OAS) cover ${totalIncome > 0 ? (((first.cpp + first.oas) / totalIncome) * 100).toFixed(0) : 0}% of the first full retirement year’s income from benefits and savings.`,
      gap
        ? `Your savings may run out at age ${result.ageMoneyRunsOut?.toFixed(1)}, before the planned household life expectancy of ${result.plannedAge}.`
        : `No unpaid shortfall is projected through planned life expectancy (primary age ${result.plannedAge}).`,
      `At ${percent(inflation.rate)} inflation, you’ll need about ${money(input.goal * discount)}/month at the first retirement to match ${money(input.goal)} today.`,
    ];
    if (result.monthlyReduction > 0)
      list.push(
        `The simplified income-based OAS reduction reaches about ${money(result.monthlyReduction, true)}/month. It uses a 60% income inclusion assumption for planned portfolio withdrawals, split equally in a joint plan.`,
      );
    else {
      const next = nextPortfolio(settled.pre);
      if (next) {
        const altered = retirementProjection(
          { ...settled, pre: { id: next.id, rate: next.rate } },
          inflation.rate,
        );
        list.push(
          `The ${next.name} assumption (${percent(next.rate)}) changes savings at first retirement by ${money(altered.savingsAtRetirement - result.savingsAtRetirement)}. Its illustrative annual swing is ±${next.swing}%; suitability is not assessed.`,
        );
      } else {
        const p = settled.people[0];
        const years = Math.min(40, p.residency + Math.max(65 - p.age, 0));
        list.push(
          `The simplified OAS residency estimate is ${years}/40 years for you; fewer than 10 years produces no estimated OAS.`,
        );
      }
    }
    return list.slice(0, 4);
  })();
  const goDashboard = () => {
    setCompleted(true);
    setWizard(false);
    setBaseline(input);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const addSavings = () => {
    if (solvers.extra === null) return;
    setInput({
      ...input,
      people: input.people.map((p) => ({
        ...p,
        monthly: p.monthly + solvers.extra! / (input.joint ? 2 : 1),
      })),
    });
  };
  const addYears = () => {
    if (solvers.later === null) return;
    setInput({
      ...input,
      people: input.people.map((p) => ({ ...p, retireAge: p.retireAge + solvers.later! })),
    });
  };
  const notes = [
    `Income goal and benefits are modelled before deductions. Contributions and salary rise 3% annually. The supplied July–September 2026 OAS baseline is $751.97, not a live quarterly payment amount.`,
    `When one partner is still working, 70% of annual income divided by 12, growing by 3% annually, offsets the household income goal. Working-partner savings continue into the combined portfolio.`,
    ...(input.joint ? [JOINT_NOTE] : []),
  ];
  return (
    <ToolsLayout
      title="Retirement Planner"
      subtitle="Find out if you’re on track, and how long your savings could last."
    >
      {wizard ? (
        <div className="wizard">
          <nav className="wizard-progress" aria-label="Plan setup progress">
            {stepNames.map((name, index) => (
              <button
                type="button"
                key={name}
                className={step === index ? "current" : index < step ? "done" : ""}
                disabled={index > step}
                onClick={() => setStep(index)}
                aria-current={step === index ? "step" : undefined}
              >
                <span>{index < step ? <Check size={14} /> : index + 1}</span>
                {name}
              </button>
            ))}
          </nav>
          <motion.div
            key={step}
            initial={reduced ? false : { opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.25 }}
            className="tool-card wizard-card"
          >
            <span className="tools-kicker">STEP {step + 1} OF 5</span>
            {step === 4 ? (
              <>
                <h2>Here’s what you’ve told us.</h2>
                <RetirementReview input={input} onEdit={setStep} />
              </>
            ) : (
              <RetirementFields
                step={step}
                input={input}
                onChange={setInput}
                inflation={inflation.rate}
              />
            )}
            <div className="wizard-actions">
              <button
                className="tool-button secondary"
                type="button"
                disabled={step === 0}
                onClick={() => setStep(step - 1)}
              >
                <ArrowLeft size={16} /> Back
              </button>
              <button
                className="tool-button"
                type="button"
                disabled={step > 0 && !valid}
                onClick={() => (step === 4 ? goDashboard() : setStep(step + 1))}
              >
                {step === 4 ? "See my plan" : "Next"} <ArrowRight size={16} />
              </button>
            </div>
          </motion.div>
        </div>
      ) : (
        <>
          <div className="calculator-layout">
            <aside className="tool-card inputs-card retirement-edit">
              <h2>Your plan, at a glance</h2>
              <p className="helper">Open a section to adjust your answers.</p>
              {stepNames.slice(0, 4).map((name, index) => (
                <details key={name}>
                  <summary>{name}</summary>
                  <RetirementFields
                    step={index}
                    input={input}
                    onChange={setInput}
                    inflation={inflation.rate}
                  />
                </details>
              ))}
              {!valid && (
                <p className="field-error" role="alert">
                  Retirement ages must be after current ages. Update About you to restore a valid
                  projection.
                </p>
              )}
              {canShowBand && (
                <Toggle label="Show best / worst case" checked={band} onChange={setBand} />
              )}
            </aside>
            <section
              id="tool-results"
              className="calculator-results"
              hidden={!valid}
              style={{ display: valid ? undefined : "none" }}
              aria-label="Retirement projection results"
            >
              <div className={`tool-card status-card ${gap ? "shortfall" : "on-track"}`} data-pdf>
                <div className="status-title">
                  {gap ? <TriangleAlert size={26} /> : <Check size={26} />}
                  <span>{gap ? "A gap to plan for" : "Your plan is on track"}</span>
                </div>
                <h2>
                  {gap
                    ? `Your savings may run out at age ${result.ageMoneyRunsOut?.toFixed(1)}.`
                    : `You’re on track through age ${result.plannedAge}.`}
                </h2>
                <p>
                  At age 90 you could have {money(result.balanceAt90)} (about{" "}
                  {money(result.balanceAt90 / (1 + inflation.rate) ** (90 - input.people[0].age))}{" "}
                  in today’s dollars).
                </p>
                <p>
                  At planned life expectancy:{" "}
                  <strong>{money(result.balanceAtLifeExpectancy)}</strong> · today’s dollars{" "}
                  {money(
                    result.balanceAtLifeExpectancy / (1 + inflation.rate) ** result.plannedYears,
                  )}
                  .
                </p>
                {gap && (
                  <div className="gap-chips">
                    <button
                      className="tool-button secondary"
                      type="button"
                      disabled={solvers.extra === null}
                      onClick={addSavings}
                    >
                      {solvers.extra === null
                        ? "More than $20,000/month"
                        : `Save ${money(solvers.extra)} more per month`}
                    </button>
                    <button
                      className="tool-button secondary"
                      type="button"
                      disabled={solvers.later === null}
                      onClick={addYears}
                    >
                      {solvers.later === null
                        ? "Not possible by age 75"
                        : `Retire ${solvers.later} years later`}
                    </button>
                  </div>
                )}
                <small>{BEFORE_LABEL}</small>
              </div>
              <div className="kpi-grid" data-pdf>
                <KpiCard
                  icon={<PiggyBank size={18} />}
                  label="Savings at retirement"
                  value={money(result.savingsAtRetirement)}
                  sub={`≈ ${money(result.savingsAtRetirement / discount)} in today’s dollars`}
                />
                {(["cpp", "oas", "pension"] as const).map((key) => (
                  <KpiCard
                    key={key}
                    icon={key === "pension" ? <Briefcase size={18} /> : <Landmark size={18} />}
                    label={
                      key === "pension"
                        ? "Workplace pension / month"
                        : `Estimated ${key.toUpperCase()} / month`
                    }
                    value={
                      key === "pension" && first.pension === 0 ? "None" : money(first[key], true)
                    }
                    sub={`${input.joint ? `You ${money(first.people[0][key], true)} · Spouse ${money(first.people[1][key], true)}. ` : ""}≈ ${money(first[key] / discount, true)} in today’s dollars`}
                    help="Amounts are averages over the first full year after the household first retires; benefits may not yet have started. Estimates use supplied 2026 baselines and trend assumptions. Once benefits start, they rise with inflation. Check My Service Canada Account for your personal estimate."
                  />
                ))}
              </div>
              <SavingsBuckets people={people} />
              <MoneyChart
                title="Your retirement journey"
                syncId="retirement-journey"
                data={points}
                xKey="age"
                band={showBand}
                extraFrom={result.plannedAge}
                shade={
                  result.ageMoneyRunsOut !== null
                    ? { from: result.ageMoneyRunsOut, to: result.endAge, label: "Shortfall years" }
                    : undefined
                }
                references={[
                  { x: input.people[0].retireAge, label: `Retire at ${input.people[0].retireAge}` },
                  ...(input.joint
                    ? [
                        {
                          x: input.people[0].age + input.people[1].retireAge - input.people[1].age,
                          label: "Spouse retires",
                        },
                      ]
                    : []),
                  { x: 90, label: `${money(result.balanceAt90)} left at 90` },
                ]}
                series={[
                  {
                    key: "preContributions",
                    label: "Contributions",
                    color: COLORS.invested,
                    type: "bar",
                    stack: "savings",
                  },
                  {
                    key: "preGrowth",
                    label: "Growth",
                    color: COLORS.growth,
                    type: "bar",
                    stack: "savings",
                  },
                  {
                    key: "retirementBalance",
                    label: "Remaining balance",
                    color: COLORS.balance,
                    type: "area",
                  },
                ]}
              />
              <MoneyChart
                title="Monthly retirement income"
                syncId="retirement-journey"
                data={incomePoints}
                xKey="age"
                height={225}
                series={[
                  { key: "cpp", label: "CPP", color: COLORS.cpp, type: "bar", stack: "income" },
                  { key: "oas", label: "OAS", color: COLORS.oas, type: "bar", stack: "income" },
                  {
                    key: "pension",
                    label: "Workplace pension",
                    color: COLORS.pension,
                    type: "bar",
                    stack: "income",
                  },
                  {
                    key: "withdrawal",
                    label: "Savings withdrawals",
                    color: COLORS.withdrawal,
                    type: "bar",
                    stack: "income",
                  },
                  {
                    key: "goal",
                    label: "Income goal",
                    color: COLORS.invested,
                    type: "line",
                    dash: "5 5",
                  },
                ]}
              />
              <div className="tool-card assumptions" data-pdf>
                <h3>How to read this plan</h3>
                {notes.map((note) => (
                  <p key={note}>{note}</p>
                ))}
                <p>
                  Status and gap-closing suggestions use planned life expectancy, not the extra
                  chart years through age {result.endAge}. Future values are shown with
                  today’s-dollar equivalents alongside. No survivor benefits are modelled.
                </p>
              </div>
              <DonutCard
                title="Where your retirement income comes from (first year)"
                total={totalIncome}
                items={[
                  { label: "CPP", value: first.cpp, color: COLORS.cpp },
                  { label: "OAS", value: first.oas, color: COLORS.oas },
                  { label: "Workplace pension", value: first.pension, color: COLORS.pension },
                  { label: "Savings", value: first.withdrawal, color: COLORS.withdrawal },
                ]}
              />
              <div data-pdf>
                <InsightBox bullets={bullets} />
              </div>
              <div className="tool-card what-if">
                <div className="what-if-heading">
                  <h3>What if?</h3>
                  <button type="button" onClick={() => setInput(baseline)}>
                    Reset to my answers
                  </button>
                </div>
                <SliderInput
                  label="Combined monthly savings"
                  value={people.reduce((s, p) => s + p.monthly, 0)}
                  onChange={(v) =>
                    setInput({
                      ...input,
                      people: input.people.map((p) => ({
                        ...p,
                        monthly: v / (input.joint ? 2 : 1),
                      })),
                    })
                  }
                  min={0}
                  max={input.joint ? 20000 : 10000}
                  step={25}
                  prefix="$"
                  helper="For joint plans, this control splits the total evenly between both partners."
                />
                <SliderInput
                  label="Your retirement age"
                  value={input.people[0].retireAge}
                  onChange={(v) =>
                    setInput({
                      ...input,
                      people: input.people.map((p, k) =>
                        k === 0 ? { ...p, retireAge: Math.round(v) } : p,
                      ),
                    })
                  }
                  min={Math.max(50, input.people[0].age + 1)}
                  max={75}
                  suffix=" yrs"
                />
                <RiskSelector
                  label="Investment mix before retirement"
                  mix={input.pre}
                  onChange={(mix) =>
                    setInput({
                      ...input,
                      pre: mix,
                      post: input.postManual ? input.post : conservativeMix(mix),
                    })
                  }
                />
                <SliderInput
                  label="Monthly income goal"
                  value={input.goal}
                  onChange={(v) => setInput({ ...input, goal: v, goalManual: true })}
                  min={0}
                  max={30000}
                  step={50}
                  prefix="$"
                />
              </div>
              <div className="tool-actions">
                <button
                  type="button"
                  className="tool-button secondary"
                  onClick={() => {
                    setWizard(true);
                    setStep(0);
                  }}
                >
                  Edit my answers
                </button>
                <button
                  type="button"
                  className="tool-button secondary"
                  onClick={() => setConfirmReset(true)}
                >
                  <RotateCcw size={15} /> Start over
                </button>
                <PdfButton
                  title="Retirement Plan"
                  summary={[
                    ...people.map(
                      (p, k) =>
                        `${k === 0 ? "You" : "Spouse"}: age ${p.age}, retire at ${p.retireAge}, life expectancy ${p.life}, income ${money(p.income)}, savings ${money(p.saved)}, monthly savings ${money(p.monthly)}, residency ${p.residency} years, work ${p.worked} years, pension ${money(p.pension)} (${p.indexed ? "indexed" : "not indexed"}).`,
                    ),
                    `Return before ${percent(input.pre.rate)}, after ${percent(input.post.rate)}. Monthly goal today ${money(input.goal)}. Inflation ${percent(inflation.rate)}.`,
                    gap
                      ? `Shortfall projected at age ${result.ageMoneyRunsOut?.toFixed(1)}.`
                      : `On track through primary age ${result.plannedAge}.`,
                  ]}
                  notes={notes}
                />
              </div>
              {confirmReset && (
                <div className="tool-card reset-confirm" role="alert">
                  <h3>Clear this plan and start over?</h3>
                  <p>
                    Your saved retirement answers in this browser will be replaced with defaults.
                  </p>
                  <div className="tool-actions">
                    <button
                      type="button"
                      className="tool-button secondary"
                      onClick={() => setConfirmReset(false)}
                    >
                      Keep my plan
                    </button>
                    <button
                      type="button"
                      className="tool-button"
                      onClick={() => {
                        setInput(retirementDefaults());
                        setCompleted(false);
                        setWizard(true);
                        setStep(0);
                        setConfirmReset(false);
                      }}
                    >
                      Clear and start over
                    </button>
                  </div>
                </div>
              )}
            </section>
          </div>
          <SeeResults />
        </>
      )}
    </ToolsLayout>
  );
}
