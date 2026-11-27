import { useMemo, useState } from "react";
import { ChevronDown, RotateCcw, Target, Undo2 } from "lucide-react";
import { ToolsLayout, SeeResults } from "../../components/tools/layout";
import {
  EducationFields,
  GLIDE_HELP,
  avatarColors,
  updateChild,
  withChildren,
} from "../../components/tools/education-fields";
import { EducationChildResult } from "../../components/tools/education-result";
import { EducationLeadForm } from "../../components/tools/education-lead";
import { ResultHero, InsightBox, InfoPopover, money, percent } from "../../components/tools/controls";
import {
  SCHOOL_TYPES,
  educationActions,
  educationDefaults,
  educationProjection,
  glideRate,
  schoolTypeForCost,
  solveEducationMonthly,
  type Child,
  type EducationInput,
} from "../../lib/finance/education";
import { EDUCATION_RULES, EDUCATION_SOURCES } from "../../lib/finance/education-rules";
import { EDUCATION_NOTE } from "../../lib/constants";
import { monthlyRate } from "../../lib/finance/growth";
import { PROVINCES, useEducationState } from "../../hooks/useEducationState";
import { useDebounced } from "../../hooks/useToolsState";
import type { PlanSummary } from "../../../api/services/education-leads";

type Undo = { before: EducationInput; after: EducationInput; label: string };
const LEAD_PROVINCES = ["ON", "BC", "QC", "other"] as const;
const childName = (child: Child, index: number) => child.name || `Child ${index + 1}`;
const clamp = (value: number, max: number) => Math.round(Math.min(max, Math.max(0, value)));

function SchoolInflationBadge({ rate }: { rate: number }) {
  return (
    <div className="inflation-badge">
      <div className="inflation-badge-values">
        <span>{`School cost inflation: ${percent(rate)} · your assumption`}</span>
        <span className="inflation-source">Set under Advanced assumptions</span>
      </div>
      <InfoPopover
        text="School costs are grown each year by this rate, which you can change under Advanced assumptions. It is separate from the headline CPI used by the other calculators, because tuition and living costs have often risen at a different pace. Today’s-dollar figures are converted back using the same rate. It is an assumption, not a forecast."
        label="About school cost inflation"
      />
    </div>
  );
}

export default function Education() {
  const [input, setInput] = useEducationState();
  const settled = useDebounced(input);
  const [activeChild, setActiveChild] = useState(0);
  const [undo, setUndo] = useState<Undo | null>(null);
  const inflation = settled.educationInflation ?? EDUCATION_RULES.inflation;
  const multiple = settled.children.length > 1;
  const todayView = settled.dollarView === "today";

  const results = useMemo(
    () => settled.children.map((child) => educationProjection(child, settled, inflation)),
    [settled, inflation],
  );
  const actions = useMemo(
    () =>
      settled.children.map((child, index) =>
        results[index].shortfall > 0.001 ? educationActions(child, settled, inflation) : null,
      ),
    [settled, results, inflation],
  );
  const totalNeeded = results.reduce((s, r) => s + r.needed, 0),
    totalToday = results.reduce((s, r) => s + r.neededToday, 0),
    paid = results.reduce((s, r) => s + r.paid, 0),
    funded = totalNeeded > 0 ? Math.min(100, (paid / totalNeeded) * 100) : 100;
  const monthly = settled.children.reduce((s, c) => s + c.monthly, 0);
  const hasGap = actions.some(Boolean);
  // Monthly total that closes every gap, using the ordinary $500-a-year grant limit.
  const monthlyNeeded = actions.every((a) => !a || a.monthly !== null)
    ? settled.children.reduce((s, c, i) => s + (actions[i] ? (actions[i]!.monthly ?? 0) : c.monthly), 0)
    : null;
  const lumpTotal = actions.every((a) => !a || a.lumpSum !== null)
    ? actions.reduce((s, a) => s + (a?.lumpSum ?? 0), 0)
    : null;
  const gapped = settled.children
    .map((child, index) => ({ child, index, action: actions[index] }))
    .filter((item) => item.action !== null);
  const coverage = Math.floor(funded);

  const bullets = useMemo(() => {
    const first = settled.children[0];
    const firstCost = first.cost ?? settled.cost;
    const ordinary = { ...settled, catchUp: false };
    const list: string[] = [];
    if (first.age <= 12) {
      let futureSaved = first.saved;
      for (let month = 0; month < 60; month++)
        futureSaved *= 1 + monthlyRate(glideRate(first.mix.rate, 18 - first.age - month / 12, settled.glide));
      // Shift today's school cost forward too, so the delayed case keeps the same calendar-year school costs.
      const delayed = solveEducationMonthly(
        { ...first, age: first.age + 5, saved: futureSaved, cost: firstCost * (1 + inflation) ** 5 },
        ordinary,
        inflation,
      );
      const now = solveEducationMonthly(first, ordinary, inflation);
      if (now !== null && delayed !== null && delayed > now)
        list.push(
          `Starting to save for ${childName(first, 0)} now, rather than in 5 years, lowers the monthly saving needed by about ${money(delayed - now)}. Existing savings are assumed to keep growing while you wait, and grant eligibility is assumed in both cases.`,
        );
    }
    list.push(
      `At ${percent(inflation)} school cost inflation, a year costing ${money(firstCost)} today is projected to cost ${money(firstCost * (1 + inflation) ** Math.max(0, 18 - first.age))} when ${childName(first, 0)} starts.`,
    );
    const olderIndex = settled.children.findIndex((c) => c.age >= 13);
    if (olderIndex >= 0) {
      const older = settled.children[olderIndex];
      list.push(
        `${childName(older, olderIndex)} is ${older.age}, so there is little time to recover from a market drop before school. ${settled.glide ? "Risk reduction already moves the assumed return toward a more cautious level." : "Consider turning on risk reduction."}`,
      );
    }
    return list.slice(0, 3);
  }, [settled, inflation]);

  const apply = (after: EducationInput, label: string) => {
    setUndo({ before: input, after, label });
    setInput(after);
  };
  const actionFor = (id: string) => {
    const index = settled.children.findIndex((c) => c.id === id);
    return index >= 0 ? actions[index] : null;
  };
  const saveMore = () => {
    const children = input.children.map((c) => {
      const action = actionFor(c.id);
      return action && action.monthly !== null
        ? { ...c, monthly: action.monthly, locked: multiple ? true : c.locked }
        : c;
    });
    apply(withChildren(input, children), "Monthly saving increased");
  };
  const addLump = () => {
    const children = input.children.map((c) => {
      const action = actionFor(c.id);
      return action && action.lumpSum !== null ? { ...c, saved: c.saved + action.lumpSum } : c;
    });
    apply({ ...input, children }, "One-time amount added to current savings");
  };
  const lowerGoal = () => {
    if (input.children.length === 1) {
      const action = actionFor(input.children[0].id);
      if (!action) return;
      apply(
        { ...input, cost: action.annualCost, schoolType: schoolTypeForCost(action.annualCost) },
        "Yearly school cost lowered",
      );
      return;
    }
    const children = input.children.map((c) => {
      const action = actionFor(c.id);
      return action ? { ...c, cost: action.annualCost } : c;
    });
    apply({ ...input, children }, "Yearly school cost lowered");
  };
  const showUndo = undo !== null && input === undo.after;

  const jumpChild = (index: number) => {
    setActiveChild(index);
    const element = document.getElementById(`result-${settled.children[index].id}`);
    element?.scrollIntoView({ behavior: "smooth", block: "start", inline: "start" });
  };

  const province = LEAD_PROVINCES.find((p) => p === settled.province) ?? "ON";
  const provinceLabel = PROVINCES.find((p) => p.value === province)?.label ?? "Ontario";
  const schoolLabel = SCHOOL_TYPES.find((t) => t.value === (settled.schoolType ?? schoolTypeForCost(settled.cost)))?.label;
  const plan: PlanSummary = {
    children: settled.children.length,
    ages: settled.children.map((c) => c.age),
    totalMonthly: clamp(monthly, 100000),
    coveragePercent: coverage,
    totalNeeded: clamp(totalNeeded, 1e8),
    totalNeededToday: clamp(totalToday, 1e8),
    province,
    resp: settled.resp,
    catchUp: settled.catchUp === true,
    schoolCostToday: clamp(settled.cost, 1e6),
    dollarView: todayView ? "today" : "future",
  };
  const monthlyText =
    monthlyNeeded === null ? "more than $10,000 a month" : `${money(monthlyNeeded)} a month`;
  const pdfSummary = [
    `Family: ${settled.children.length} ${multiple ? "children" : "child"}, total monthly saving ${money(monthly)}.`,
    `School: 4 years starting at age 18. Yearly cost today ${money(settled.cost)}${schoolLabel ? ` (${schoolLabel})` : ""}. School cost inflation ${percent(inflation)}, your assumption.`,
    `Province: ${provinceLabel}. RESP grants ${settled.resp ? "on" : "off"}; catch-up grant room ${settled.catchUp ? "on" : "off"}; risk reduction ${settled.glide ? "on" : "off"}. Results on screen are shown in ${todayView ? "today’s" : "future"} dollars.`,
    `Family school costs ${money(totalNeeded)} in future dollars (${money(totalToday)} in today’s dollars). On track to cover ${coverage}%.`,
    hasGap
      ? `Saving about ${monthlyText} in total would close the gap (using the ordinary $500-a-year grant limit).`
      : "The plan covers the projected school costs under these assumptions.",
    ...settled.children.map(
      (child, index) =>
        `${childName(child, index)}: age ${child.age}, saved ${money(child.saved)}, monthly ${money(child.monthly)}, assumed return ${percent(child.mix.rate)}, yearly school cost today ${money(child.cost ?? settled.cost)}, projected balance at 18 ${money(results[index].savingsAt18)}, ${Math.floor(results[index].funded)}% covered.`,
    ),
  ];

  return (
    <ToolsLayout
      title="Education Fund Planner"
      subtitle="Plan for your children’s university or college — one child at a time."
      badge={<SchoolInflationBadge rate={input.educationInflation ?? EDUCATION_RULES.inflation} />}
    >
      <div className="calculator-layout">
        <aside className="tool-card inputs-card education-inputs">
          <EducationFields input={input} onChange={setInput} />
        </aside>
        <section id="tool-results" className="calculator-results" aria-label="Education planning results">
          <div data-pdf>
            <ResultHero
              value={todayView ? totalToday : totalNeeded}
              title={`You’ll need about this much for ${multiple ? `${settled.children.length} children’s` : "your child’s"} education${todayView ? ", in today’s dollars" : ", in future dollars"}`}
              subtitle={
                todayView
                  ? `That’s ${money(totalNeeded)} in future dollars, counting each school year’s cost when it is paid.`
                  : `That’s ${money(totalToday)} in today’s dollars. Future dollars count each school year’s cost when it is paid.`
              }
              extra={
                <p className="education-top-sentence">
                  {hasGap ? (
                    <>
                      You’re on track to cover <strong>{coverage}%</strong>. Saving about{" "}
                      <strong>{monthlyText}</strong> in total would close the gap.{" "}
                      {settled.resp && "This uses the ordinary $500-a-year grant limit, a cautious assumption."}
                    </>
                  ) : (
                    <>
                      You’re on track to cover <strong>100%</strong> with <strong>{money(monthly)} a month</strong>{" "}
                      under these assumptions.
                    </>
                  )}
                </p>
              }
            />
          </div>

          {(hasGap || showUndo) && (
            <div className="tool-card close-gap" aria-live="polite">
              <h2>
                <Target size={20} aria-hidden="true" /> Close the gap
              </h2>
              {hasGap ? (
                <>
                  <p>
                    Pick one option to see its effect. Each amount is worked out before you apply it, and you can
                    undo the change.
                  </p>
                  <ul className="close-gap-options">
                    <li>
                      <span>Save more per month</span>
                      <strong>{monthlyNeeded === null ? "More than $10,000" : `${money(monthlyNeeded)}/month`}</strong>
                      <small>
                        Total for the family, up from {money(monthly)}. Uses the ordinary $500-a-year grant limit.
                      </small>
                      <button
                        type="button"
                        className="tool-button"
                        disabled={monthlyNeeded === null}
                        onClick={saveMore}
                      >
                        Use this saving
                      </button>
                    </li>
                    <li>
                      <span>Add a one-time amount</span>
                      <strong>{lumpTotal === null ? "More than $2 million" : money(lumpTotal)}</strong>
                      <small>
                        Deposited today and added to current savings{multiple ? ", split by child as needed" : ""}. No
                        grant is assumed on this deposit.
                      </small>
                      <button type="button" className="tool-button" disabled={lumpTotal === null} onClick={addLump}>
                        Add this deposit
                      </button>
                    </li>
                    <li>
                      <span>Lower the goal</span>
                      <strong>
                        {gapped.length === 1
                          ? `${money(gapped[0].action!.annualCost)}/year`
                          : "Varies by child"}
                      </strong>
                      <small>
                        {gapped.length === 1
                          ? `Yearly school cost in today’s dollars${multiple ? ` for ${childName(gapped[0].child, gapped[0].index)}` : ""}, down from ${money(gapped[0].child.cost ?? settled.cost)}.`
                          : `Yearly cost today: ${gapped.map(({ child, index, action }) => `${childName(child, index)} ${money(action!.annualCost)}`).join(", ")}.`}
                      </small>
                      <button type="button" className="tool-button" onClick={lowerGoal}>
                        Use this cost
                      </button>
                    </li>
                  </ul>
                </>
              ) : (
                <p>The gap is closed under these assumptions.</p>
              )}
              {showUndo && (
                <div className="close-gap-undo">
                  <span>{undo.label}.</span>
                  <button
                    type="button"
                    className="tool-button secondary"
                    onClick={() => {
                      setInput(undo.before);
                      setUndo(null);
                    }}
                  >
                    <Undo2 size={16} aria-hidden="true" /> Undo
                  </button>
                </div>
              )}
            </div>
          )}

          {multiple && (
            <div className="tool-card family-funding-bars" data-pdf>
              {settled.children.map((child, index) => (
                <button type="button" key={child.id} onClick={() => jumpChild(index)}>
                  <span className="child-avatar" style={{ background: avatarColors[index] }}>
                    {childName(child, index)[0]}
                  </span>
                  <span>{childName(child, index)}</span>
                  <i>
                    <span style={{ width: `${results[index].funded}%` }} />
                  </i>
                  <strong>{Math.floor(results[index].funded)}%</strong>
                </button>
              ))}
            </div>
          )}
          <div className="education-child-stack">
            {settled.children.map((child, index) => (
              <EducationChildResult
                key={child.id}
                child={child}
                index={index}
                input={settled}
                inflation={inflation}
                multiple={multiple}
                onChange={(update) => setInput(updateChild(input, child.id, update))}
              />
            ))}
          </div>
          {multiple && (
            <nav className="child-dots" aria-label="Child result cards">
              {settled.children.map((child, index) => (
                <button
                  type="button"
                  aria-label={`View ${childName(child, index)} results`}
                  aria-current={activeChild === index ? "true" : undefined}
                  key={child.id}
                  onClick={() => jumpChild(index)}
                >
                  <span />
                </button>
              ))}
            </nav>
          )}
          <div data-pdf>
            <InsightBox bullets={bullets} />
          </div>

          <details className="tool-card how-calculate">
            <summary>
              How we calculate this <ChevronDown size={18} aria-hidden="true" />
            </summary>
            <ul>
              <li>
                School lasts 4 years from the year your child turns 18. Each year’s cost starts from today’s amount
                and grows by your school cost inflation ({percent(inflation)}), so the four payments differ.
                Today’s-dollar figures convert each payment back using the same rate.
              </li>
              <li>
                The projection runs in whole age-years starting today, with monthly contributions and monthly
                growth. Calendar-year grant rules are estimated from your child’s age.
              </li>
              <li>
                Federal grant (CESG): 20% of up to $2,500 a year ($500), with a lifetime maximum of $7,200. With
                catch-up on, up to $1,000 a year while unused room remains. The “monthly needed” figures always use
                the ordinary $500 a year.
              </li>
              <li>
                At ages 16 and 17, grants are only included if at least $2,000 was contributed before the end of
                the year the child turned 15, or at least $100 a year in any 4 earlier years. You can also mark
                this as already met under Advanced assumptions.
              </li>
              <li>
                Quebec: the basic QESI of 10%, up to $250 a year and $3,600 in total, added at the end of each
                model year. The income-based extra amount and carry-forward of unused room are not included.
              </li>
              <li>
                British Columbia: a one-time $1,200 when the child is 6, 7 or 8, unless you mark it as already
                received. No end date is assumed; check that the program is still open before relying on it.
              </li>
              <li>
                RESP contributions are capped at $50,000 per child. Saving beyond that, or beyond what attracts a
                grant, is treated as savings outside the RESP with no grant; tax and fees on it are not modelled.
                A current balance does not show your past contributions, so enter them under Advanced if you know
                them.
              </li>
              <li>{GLIDE_HELP}</li>
              <li>
                Not included: the Canada Learning Bond, tax on withdrawals, account fees, scholarships and student
                aid.
              </li>
            </ul>
            <p>
              Sources:{" "}
              {EDUCATION_SOURCES.map((source, index) => (
                <span key={source.url}>
                  {index > 0 && " · "}
                  <a href={source.url} target="_blank" rel="noreferrer">
                    {source.label}
                  </a>
                </span>
              ))}
              . Rules last checked {EDUCATION_RULES.lastUpdated}.
            </p>
          </details>

          <div className="tool-actions">
            <button
              type="button"
              className="tool-button secondary"
              onClick={() => {
                setInput(educationDefaults());
                setUndo(null);
                setActiveChild(0);
              }}
            >
              <RotateCcw size={16} /> Reset
            </button>
          </div>
          <EducationLeadForm
            plan={plan}
            pdf={{ title: "Education Fund Plan", summary: pdfSummary, notes: settled.resp ? [EDUCATION_NOTE] : [] }}
          />
        </section>
      </div>
      <SeeResults />
    </ToolsLayout>
  );
}
