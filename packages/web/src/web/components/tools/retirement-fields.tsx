import { Users, UserRound } from "lucide-react";
import { SliderInput, RiskSelector, Toggle, money, percent } from "./controls";
import { conservativeMix, type Mix } from "../../lib/portfolios";
import { type Person, type RetirementInput } from "../../lib/finance/retirement";
export const stepNames = ["Household", "About you", "Savings", "Pensions & goal", "Review"];
export function RetirementFields({
  step,
  input,
  onChange,
  inflation,
}: {
  step: number;
  input: RetirementInput;
  onChange: (v: RetirementInput) => void;
  inflation: number;
}) {
  const people = input.people.slice(0, input.joint ? 2 : 1);
  const changePerson = (index: number, key: keyof Person, value: number | boolean) => {
    const updated = input.people.map((p, k) => (k === index ? { ...p, [key]: value } : p));
    if (key === "age") {
      updated[index].residency = Math.min(updated[index].residency, Number(value) - 18);
      updated[index].worked = Math.min(updated[index].worked, Number(value) - 18);
    }
    let goal = input.goal;
    if (!input.goalManual && key === "income")
      goal =
        Math.round(
          (0.7 * updated.slice(0, input.joint ? 2 : 1).reduce((s, p) => s + p.income, 0)) / 12 / 50,
        ) * 50;
    onChange({ ...input, people: updated, goal });
  };
  if (step === 0)
    return (
      <>
        <h2>Let’s start with your household.</h2>
        <p className="helper">Choose who this plan is for.</p>
        <fieldset className="choice-fieldset">
          <legend>What’s your marital status?</legend>
          <div className="choice-cards">
            {[
              { value: false, label: "Single", icon: UserRound },
              { value: true, label: "Married / Common-law", icon: Users },
            ].map((o) => (
              <button
                type="button"
                key={o.label}
                className={input.married === o.value ? "selected" : ""}
                aria-pressed={input.married === o.value}
                onClick={() =>
                  onChange({
                    ...input,
                    married: o.value,
                    joint: o.value ? input.joint : false,
                    goal: input.goalManual
                      ? input.goal
                      : Math.round((0.7 * input.people[0].income) / 12 / 50) * 50,
                  })
                }
              >
                <o.icon size={25} />
                {o.label}
              </button>
            ))}
          </div>
        </fieldset>
        {input.married && (
          <fieldset className="choice-fieldset">
            <legend>Which plan would you like?</legend>
            <div className="choice-cards">
              {[
                { value: false, label: "Single plan — just me" },
                { value: true, label: "Joint plan — both of us" },
              ].map((o) => (
                <button
                  type="button"
                  className={input.joint === o.value ? "selected" : ""}
                  key={o.label}
                  aria-pressed={input.joint === o.value}
                  onClick={() =>
                    onChange({
                      ...input,
                      joint: o.value,
                      goal: input.goalManual
                        ? input.goal
                        : Math.round(
                            (0.7 *
                              input.people
                                .slice(0, o.value ? 2 : 1)
                                .reduce((s, p) => s + p.income, 0)) /
                              12 /
                              50,
                          ) * 50,
                    })
                  }
                >
                  {o.label}
                </button>
              ))}
            </div>
            <p className="helper">
              A joint plan combines both of your savings, pensions and government benefits into one
              household picture.
            </p>
          </fieldset>
        )}
      </>
    );
  return (
    <>
      <div className={`person-columns ${input.joint ? "joint" : ""}`}>
        {people.map((person, index) => (
          <div className="person-fields" key={index}>
            <h3>{index === 0 ? "You" : "Your spouse"}</h3>
            {step === 1 && (
              <>
                <SliderInput
                  label="So, how old are you?"
                  value={person.age}
                  min={18}
                  max={70}
                  onChange={(v) => changePerson(index, "age", Math.round(v))}
                  suffix=" yrs"
                />
                <SliderInput
                  label="At what age do you plan to retire?"
                  value={person.retireAge}
                  min={50}
                  max={75}
                  onChange={(v) => changePerson(index, "retireAge", Math.round(v))}
                  suffix=" yrs"
                />
                {person.retireAge <= person.age && (
                  <p className="field-error" role="alert">
                    Retirement age must be after your current age.
                  </p>
                )}
                <SliderInput
                  label="How long do you expect to live?"
                  value={person.life}
                  min={80}
                  max={100}
                  onChange={(v) => changePerson(index, "life", Math.round(v))}
                  suffix=" yrs"
                  help="Think about your family history. If parents or grandparents lived into their 90s, choose a higher age. Planning for a longer life is the safer choice."
                />
                <SliderInput
                  label="How much do you earn per year? (before tax)"
                  value={person.income}
                  min={0}
                  max={400000}
                  step={1000}
                  prefix="$"
                  onChange={(v) => changePerson(index, "income", v)}
                />
                <SliderInput
                  label="Years lived in Canada after age 18"
                  value={person.residency}
                  min={0}
                  max={Math.min(60, person.age - 18)}
                  onChange={(v) => changePerson(index, "residency", Math.round(v))}
                  suffix=" yrs"
                  help="Used to estimate Old Age Security (OAS). This simplified model requires at least 10 years after age 18 for partial OAS and 40 for full OAS. We assume you remain in Canada until 65."
                />
                <SliderInput
                  label="Years worked full time in Canada"
                  value={person.worked}
                  min={0}
                  max={Math.min(50, person.age - 18)}
                  onChange={(v) => changePerson(index, "worked", Math.round(v))}
                  suffix=" yrs"
                  help="Used to estimate CPP. About 39 years of full-time work at or above maximum pensionable earnings gives the full amount in this simplified model. Future working years until retirement are added."
                />
              </>
            )}
            {step === 2 && (
              <>
                <SliderInput
                  label="How much have you saved for retirement so far?"
                  value={person.saved}
                  min={0}
                  max={3000000}
                  step={1000}
                  prefix="$"
                  onChange={(v) => changePerson(index, "saved", v)}
                  helper="Include your combined registered and non-registered retirement savings."
                />
                <SliderInput
                  label="What are your monthly savings?"
                  value={person.monthly}
                  min={0}
                  max={10000}
                  step={25}
                  prefix="$"
                  onChange={(v) => changePerson(index, "monthly", v)}
                  helper="Everything you are saving for retirement, across all accounts. We assume monthly savings contributions increase by 3% every year, in line with salary growth."
                />
              </>
            )}
            {step === 3 && (
              <>
                <Toggle
                  label="Does your employer offer a pension plan?"
                  checked={person.hasPension}
                  onChange={(v) => changePerson(index, "hasPension", v)}
                />
                {person.hasPension && (
                  <>
                    <SliderInput
                      label="Expected monthly pension at retirement (today’s dollars)"
                      value={person.pension}
                      min={0}
                      max={15000}
                      step={50}
                      prefix="$"
                      onChange={(v) => changePerson(index, "pension", v)}
                      help="Check your annual pension statement from your employer for your estimated monthly pension at retirement."
                    />
                    <Toggle
                      label="Is your pension indexed to inflation?"
                      checked={person.indexed}
                      onChange={(v) => changePerson(index, "indexed", v)}
                      help="An indexed pension goes up with the cost of living. Many private-sector pensions are not indexed."
                    />
                  </>
                )}
              </>
            )}
          </div>
        ))}
      </div>
      {step === 2 && (
        <div className="household-fields">
          <RiskSelector
            label="Investment mix before retirement"
            mix={input.pre}
            onChange={(mix: Mix) =>
              onChange({
                ...input,
                pre: mix,
                post: input.postManual ? input.post : conservativeMix(mix),
              })
            }
          />
          <RiskSelector
            label="Investment mix after retirement"
            mix={input.post}
            onChange={(mix: Mix) => onChange({ ...input, post: mix, postManual: true })}
          />
          <p className="helper">
            The initial after-retirement mix is one entry more conservative in the supplied list. It
            updates automatically until you edit it. Portfolio risk labels are illustrative, not a
            personal recommendation.
          </p>
        </div>
      )}
      {step === 3 && (
        <div className="household-fields">
          <SliderInput
            label="How much would you need per month if you retired today?"
            value={input.goal}
            min={0}
            max={30000}
            step={50}
            prefix="$"
            onChange={(v) => onChange({ ...input, goal: v, goalManual: true })}
            help="A 60–80% income replacement assumption is a starting point, not a rule. Think about housing, travel, health costs and helping family."
          />
          <p className="inflation-info">
            At {percent(inflation)} inflation, {money(input.goal)}/month today will be about{" "}
            {money(
              input.goal * (1 + inflation) ** Math.min(...people.map((p) => p.retireAge - p.age)),
            )}
            /month when your household first retires.
          </p>
        </div>
      )}
    </>
  );
}
export function RetirementReview({
  input,
  onEdit,
}: {
  input: RetirementInput;
  onEdit?: (v: number) => void;
}) {
  const people = input.people.slice(0, input.joint ? 2 : 1);
  return (
    <div className="review-summary">
      <div className="review-group">
        <h3>
          Household{" "}
          {onEdit && (
            <button type="button" onClick={() => onEdit(0)}>
              Edit
            </button>
          )}
        </h3>
        <p>
          {input.joint
            ? "Joint plan — both of us"
            : input.married
              ? "Single plan — just me"
              : "Single"}
        </p>
      </div>
      {people.map((p, index) => (
        <div className="review-group" key={index}>
          <h3>
            {index === 0 ? "You" : "Your spouse"}{" "}
            {onEdit && (
              <button type="button" onClick={() => onEdit(1)}>
                Edit
              </button>
            )}
          </h3>
          <p>
            Age {p.age} · Retire at {p.retireAge} · Plan to age {p.life}
          </p>
          <p>
            Annual income {money(p.income)} · {p.residency} residency years · {p.worked} working
            years
          </p>
          <p>
            Savings {money(p.saved)} · Monthly contribution {money(p.monthly)}
          </p>
          <p>
            Workplace pension:{" "}
            {p.hasPension
              ? `${money(p.pension)}/month in today’s dollars, ${p.indexed ? "indexed" : "not indexed"}`
              : "None"}
          </p>
        </div>
      ))}
      <div className="review-group">
        <h3>
          Savings & investments{" "}
          {onEdit && (
            <button type="button" onClick={() => onEdit(2)}>
              Edit
            </button>
          )}
        </h3>
        <p>
          Return before retirement {percent(input.pre.rate)} · After {percent(input.post.rate)}
        </p>
        <p>Contributions and working salary increase 3% annually.</p>
      </div>
      <div className="review-group">
        <h3>
          Household income goal{" "}
          {onEdit && (
            <button type="button" onClick={() => onEdit(3)}>
              Edit
            </button>
          )}
        </h3>
        <p>{money(input.goal)}/month in today’s dollars</p>
      </div>
    </div>
  );
}
