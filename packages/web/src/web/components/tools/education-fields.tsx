import { Minus, Plus } from "lucide-react";
import "./education.css";
import { SliderInput, RiskSelector, Toggle, ChoiceSelect, money } from "./controls";
import {
  SCHOOL_TYPES,
  createChild,
  singleChildCost,
  educationRisk,
  schoolTypeForCost,
  splitChildren,
  type Child,
  type EducationInput,
} from "../../lib/finance/education";
import { EDUCATION_RULES } from "../../lib/finance/education-rules";
import { PROVINCES } from "../../hooks/useEducationState";
import { educationMix } from "../../lib/portfolios";
import { EDUCATION_NOTE } from "../../lib/constants";
export const avatarColors = [
  "linear-gradient(#071a3366,#071a3366),linear-gradient(135deg,#0B2545,#2563EB)",
  "linear-gradient(#071a3366,#071a3366),linear-gradient(135deg,#2563EB,#38BDF8)",
  "linear-gradient(#071a3366,#071a3366),linear-gradient(135deg,#0B2545,#38BDF8)",
  "linear-gradient(#071a3366,#071a3366),linear-gradient(135deg,#1E4E8C,#3B82F6)",
  "linear-gradient(#071a3366,#071a3366),linear-gradient(135deg,#13315C,#2563EB)",
];
const schoolOptions = SCHOOL_TYPES.map((type) => ({
  value: type.value,
  label: type.cost === null ? type.label : `${type.label} · ${money(type.cost)}/yr`,
}));
const childName = (child: Child, index: number) => child.name || `Child ${index + 1}`;
/** Keeps the requested family total equal to the sum of each child's amount. */
export function withChildren(input: EducationInput, children: Child[]): EducationInput {
  return { ...input, children, totalMonthly: children.reduce((s, c) => s + c.monthly, 0) };
}
/** Applies one child's edit. With several children a new monthly amount locks that child and the others share the rest. */
export function updateChild(input: EducationInput, id: string, update: Partial<Child>): EducationInput {
  let children = input.children.map((c) => (c.id === id ? { ...c, ...update } : c));
  if ("monthly" in update && input.children.length > 1) {
    children = children.map((c) => (c.id === id ? { ...c, locked: true } : c));
    // Other unlocked children share whatever remains of the family total.
    if (children.some((c) => !c.locked)) children = splitChildren(children, input.totalMonthly);
  }
  return withChildren(input, children);
}
export const GLIDE_HELP = `When on, each child’s assumed return moves gradually toward ${(EDUCATION_RULES.glideTarget * 100).toFixed(1)}% over the last ${EDUCATION_RULES.glideYears} years before school, and stays at ${(EDUCATION_RULES.glideTarget * 100).toFixed(1)}% during school. A return you chose below ${(EDUCATION_RULES.glideTarget * 100).toFixed(1)}% is never raised. This illustrates a more cautious mix; it is not a guarantee and losses are still possible.`;
export function EducationFields({
  input,
  onChange,
}: {
  input: EducationInput;
  onChange: (v: EducationInput) => void;
}) {
  const count = input.children.length;
  const multiple = count > 1;
  const changeChild = (id: string, update: Partial<Child>) => onChange(updateChild(input, id, update));
  const setCount = (next: number) => {
    if (next < 1 || next > 5) return;
    const children =
      next < count ? input.children.slice(0, next) : [...input.children, createChild(count, 0)];
    const total = Math.max(
      input.totalMonthly,
      children.filter((c) => c.locked).reduce((s, c) => s + c.monthly, 0),
    );
    onChange(singleChildCost(withChildren(input, splitChildren(children, total))));
  };
  const setSchoolType = (schoolType: string) => {
    const preset = SCHOOL_TYPES.find((type) => type.value === schoolType)?.cost;
    onChange({ ...input, schoolType, cost: preset ?? input.cost });
  };
  const childSchool = (child: Child) =>
    child.cost === null ? "family" : schoolTypeForCost(child.cost);
  const setChildSchool = (child: Child, value: string) => {
    if (value === "family") return changeChild(child.id, { cost: null });
    const preset = SCHOOL_TYPES.find((type) => type.value === value)?.cost;
    // A custom amount starts from a value that is not one of the presets, so the editor stays open.
    changeChild(child.id, { cost: preset ?? (schoolTypeForCost(input.cost) === "custom" ? input.cost : 15000) });
  };
  const inflationPercent = (input.educationInflation ?? EDUCATION_RULES.inflation) * 100;
  return (
    <>
      <h2>Family</h2>
      <div className="control-title">
        <span>How many children are you saving for?</span>
      </div>
      <div className="child-stepper">
        <button
          type="button"
          aria-label="Remove last child"
          disabled={count === 1}
          onClick={() => setCount(count - 1)}
        >
          <Minus size={17} />
        </button>
        <output aria-live="polite">{count}</output>
        <button
          type="button"
          aria-label="Add child"
          disabled={count === 5}
          onClick={() => setCount(count + 1)}
        >
          <Plus size={17} />
        </button>
      </div>
      {multiple && (
        <>
          <SliderInput
            label="Total monthly saving for education"
            value={input.totalMonthly}
            min={0}
            max={5000}
            step={10}
            prefix="$"
            onChange={(v) => onChange(withChildren(input, splitChildren(input.children, v)))}
            helper="Shared evenly, except for children whose amount you set yourself."
          />
          {input.children.some((c) => c.locked) && (
            <button
              type="button"
              className="tools-inline-link"
              onClick={() =>
                onChange(
                  withChildren(
                    input,
                    splitChildren(
                      input.children.map((c) => ({ ...c, locked: false })),
                      input.totalMonthly,
                    ),
                  ),
                )
              }
            >
              Share evenly again
            </button>
          )}
        </>
      )}
      {input.children.map((child, index) => (
        <div className="child-input-card" key={child.id}>
          <div className="child-card-heading">
            <span className="child-avatar" style={{ background: avatarColors[index] }}>
              {childName(child, index)[0].toUpperCase()}
            </span>
            <label>
              Child’s name (optional)
              <input
                aria-label={`Child ${index + 1} name`}
                value={child.name}
                maxLength={40}
                onChange={(e) => changeChild(child.id, { name: e.target.value })}
              />
            </label>
          </div>
          <SliderInput
            label="Current age"
            value={child.age}
            min={0}
            max={17}
            suffix=" yrs"
            onChange={(v) =>
              changeChild(child.id, {
                age: Math.round(v),
                mix: child.manualMix ? child.mix : educationMix(18 - Math.round(v)),
              })
            }
          />
          <SliderInput
            label="Already saved for this child"
            value={child.saved}
            min={0}
            max={200000}
            step={500}
            prefix="$"
            onChange={(v) => changeChild(child.id, { saved: v })}
            help="The current RESP or other savings balance for this child, including any grants already paid in. A balance does not show how much of it was your own contributions; add that under Advanced if you know it."
          />
          <SliderInput
            label={multiple ? "Monthly saving for this child" : "Monthly saving"}
            value={child.monthly}
            min={0}
            max={5000}
            step={5}
            prefix="$"
            onChange={(v) => changeChild(child.id, { monthly: v })}
          />
          {multiple && child.locked && (
            <span className="child-manual-badge">Amount set by you</span>
          )}
          <RiskSelector
            label={`Investment mix for ${multiple ? childName(child, index) : "this child"}`}
            mix={child.mix}
            onChange={(mix) => changeChild(child.id, { mix, manualMix: true })}
            riskNote={`${educationRisk(child.mix)} This is an illustration, not the worst possible loss.`}
          />
          {child.manualMix && (
            <button
              type="button"
              className="tools-inline-link"
              onClick={() =>
                changeChild(child.id, { mix: educationMix(18 - child.age), manualMix: false })
              }
            >
              Use the suggested mix for this age
            </button>
          )}
          {multiple && (
            <>
              <ChoiceSelect
                label={`School for ${childName(child, index)}`}
                value={childSchool(child)}
                onChange={(value) => setChildSchool(child, value)}
                options={[{ value: "family", label: "Same as family choice" }, ...schoolOptions]}
              />
              {child.cost !== null && childSchool(child) === "custom" && (
                <SliderInput
                  label={`${childName(child, index)}’s cost per year (today’s dollars)`}
                  value={child.cost}
                  min={1000}
                  max={100000}
                  step={500}
                  prefix="$"
                  onChange={(cost) => changeChild(child.id, { cost })}
                />
              )}
            </>
          )}
        </div>
      ))}
      <div className="household-fields">
        <h2>School</h2>
        <ChoiceSelect
          label={multiple ? "Type of school (family choice)" : "Type of school"}
          value={input.schoolType ?? schoolTypeForCost(input.cost)}
          onChange={setSchoolType}
          options={schoolOptions}
        />
        {(input.schoolType ?? schoolTypeForCost(input.cost)) === "custom" && (
          <SliderInput
            label="Cost per year (today’s dollars)"
            value={input.cost}
            min={1000}
            max={100000}
            step={500}
            prefix="$"
            onChange={(cost) => onChange({ ...input, cost })}
            help="Include tuition, books, housing and living costs."
          />
        )}
        <p className="inflation-info">
          Costs are per school year in today’s dollars. We plan for 4 years starting at age 18,
          and raise each year’s cost by {inflationPercent.toFixed(1)}% a year until it is paid.
          The preset amounts are planning estimates, not tuition quotes.
        </p>
        <ChoiceSelect
          label="Show amounts in"
          value={input.dollarView ?? "future"}
          onChange={(value) =>
            onChange({ ...input, dollarView: value === "today" ? "today" : "future" })
          }
          options={[
            { value: "future", label: "Future dollars (when each cost is paid)" },
            { value: "today", label: "Today’s dollars (today’s buying power)" },
          ]}
        />
      </div>
      <div className="household-fields">
        <h2>Investing</h2>
        <Toggle
          label="Use an RESP and include government grants"
          checked={input.resp}
          onChange={(resp) => onChange({ ...input, resp })}
          help="The basic Canada Education Savings Grant adds 20% of contributions, up to $500 a year and $7,200 in a child’s lifetime. Turn this off if your child is not eligible, or to plan without any grants."
        />
        <Toggle
          label="Reduce risk as school gets closer"
          checked={input.glide}
          onChange={(glide) => onChange({ ...input, glide })}
          help={GLIDE_HELP}
        />
        {input.children.some((child) => child.mix.id !== "savings") && (
          <Toggle
            label="Show tough and strong market scenarios"
            checked={input.band}
            onChange={(band) => onChange({ ...input, band })}
            help="Recalculates the whole plan with returns 2% lower and 2% higher. These are scenarios, not the chance of any outcome."
          />
        )}
        {input.resp && <p className="education-grant-note">{EDUCATION_NOTE}</p>}
      </div>
      <details className="education-advanced">
        <summary>Advanced assumptions</summary>
        <div className="education-advanced-body">
          <SliderInput
            label="School cost inflation"
            value={Number(inflationPercent.toFixed(2))}
            min={0}
            max={10}
            step={0.1}
            suffix="%"
            onChange={(v) => onChange({ ...input, educationInflation: Math.round(v * 10) / 1000 })}
            help="How fast school costs rise each year. This is your assumption and is separate from the headline inflation rate used by the other calculators."
          />
          <ChoiceSelect
            label="Province"
            value={input.province ?? "ON"}
            onChange={(province) => onChange({ ...input, province })}
            options={[...PROVINCES]}
          />
          {input.province === "BC" && (
            <p className="helper">
              British Columbia: adds a one-time $1,200 BC Training and Education Savings Grant in
              the year the child is 6, 7 or 8, if an application is made while eligible. The child
              and parent must be BC residents. Check current rules with your RESP provider.
            </p>
          )}
          {input.province === "QC" && (
            <p className="helper">
              Quebec: adds the basic Quebec Education Savings Incentive of 10% of contributions, up
              to $250 a year and $3,600 per child. The income-based extra amount and catch-up of
              unused room are not included.
            </p>
          )}
          {input.resp && (
            <Toggle
              label="Catch up on unused grant room"
              checked={input.catchUp === true}
              onChange={(catchUp) => onChange({ ...input, catchUp })}
              help="Allows up to $1,000 of grant a year (on $5,000 of contributions) while unused room remains. Room builds at $500 for each calendar year from birth or 2007, including this year, less grants already received. Calendar years are estimated from age. The ‘monthly needed’ figure always uses the ordinary $500 a year."
            />
          )}
          {input.children.map((child, index) => (
            <fieldset className="education-child-advanced" key={child.id}>
              <legend>{childName(child, index)}</legend>
              <SliderInput
                label="Grants already received (federal)"
                value={child.grantsReceived ?? 0}
                min={0}
                max={7200}
                step={50}
                prefix="$"
                onChange={(grantsReceived) => changeChild(child.id, { grantsReceived })}
                help="Canada Education Savings Grant already paid into this child’s RESP. It reduces the remaining $7,200 lifetime grant and catch-up room. We assume it is already in the saved balance."
              />
              <SliderInput
                label="Your RESP contributions so far"
                value={child.respContributionsReceived ?? 0}
                min={0}
                max={50000}
                step={100}
                prefix="$"
                onChange={(respContributionsReceived) =>
                  changeChild(child.id, { respContributionsReceived })
                }
                help="Used for the $50,000 lifetime RESP contribution limit and the age 16–17 grant rule. Saving above the limit is shown as non-RESP savings with no grant."
              />
              {input.province === "QC" && (
                <SliderInput
                  label="Quebec incentive already received"
                  value={child.qesiReceived ?? 0}
                  min={0}
                  max={3600}
                  step={25}
                  prefix="$"
                  onChange={(qesiReceived) => changeChild(child.id, { qesiReceived })}
                />
              )}
              {input.province === "BC" && (
                <Toggle
                  label="BC $1,200 grant already received"
                  checked={child.bcReceived === true}
                  onChange={(bcReceived) => changeChild(child.id, { bcReceived })}
                />
              )}
              {child.age >= 14 && input.resp && (
                <Toggle
                  label="Already meets the age 16–17 grant rule"
                  checked={child.eligible16 === true}
                  onChange={(eligible16) => changeChild(child.id, { eligible16 })}
                  help="At 16 and 17, grants are paid only if, by the end of the year the child turned 15, at least $2,000 was contributed (and not withdrawn), or at least $100 a year was contributed in any 4 earlier years. Eligibility is not automatic."
                />
              )}
            </fieldset>
          ))}
        </div>
      </details>
    </>
  );
}
