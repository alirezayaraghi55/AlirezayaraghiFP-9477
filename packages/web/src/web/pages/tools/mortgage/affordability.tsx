import { useMemo } from "react";
import { MortgageShell, ResultCard, ScenarioTiles, StatGrid, Tip } from "../../../components/tools/mortgage/frame";
import { ComfortMeter, Gauge } from "../../../components/tools/mortgage/charts";
import {
  CurrencyInput,
  FieldGroup,
  OptionalCurrencyInput,
  PercentInput,
  Segmented,
  YesNo,
} from "../../../components/tools/mortgage/fields";
import { cents, rate2 } from "../../../components/tools/mortgage/format";
import { money, percent } from "../../../components/tools/controls";
import {
  booleanCodec,
  enumCodec,
  numberCodec,
  optionalNumberCodec,
  useUrlState,
  type Codecs,
} from "../../../hooks/useUrlState";
import {
  affordability,
  monthlyDebts,
  type AffordabilityInput,
} from "../../../lib/finance/mortgage-affordability";
import { MORTGAGE_RULES as R, qualifyingRate } from "../../../lib/finance/mortgage-rules";

type State = {
  i: number;
  db: number;
  cb: number;
  d: number;
  r: number;
  y: "25" | "30";
  tx: number | null;
  h: number;
  cf: number;
  ft: boolean;
  nb: boolean;
  po: number | null;
};

const DEFAULTS: State = {
  i: 120_000,
  db: 400,
  cb: 0,
  d: 100_000,
  r: 4.5,
  y: "25",
  tx: null,
  h: R.heatDefault,
  cf: 0,
  ft: false,
  nb: false,
  po: null,
};

const CODECS: Codecs<State> = {
  i: numberCodec(0, 10_000_000),
  db: numberCodec(0, 100_000),
  cb: numberCodec(0, 1_000_000),
  d: numberCodec(0, 20_000_000),
  r: numberCodec(0, 25),
  y: enumCodec(["25", "30"] as const),
  tx: optionalNumberCodec(0, 100_000),
  h: numberCodec(0, 10_000),
  cf: numberCodec(0, 20_000),
  ft: booleanCodec,
  nb: booleanCodec,
  po: optionalNumberCodec(0, 100_000),
};

const BINDING_TEXT = {
  gds: "Your housing costs set the limit: at a higher price, the stress-test payment plus property tax, heat and condo fees would go over 39% of your income (GDS).",
  tds: "Your other debts set the limit: at a higher price, housing costs plus your monthly debts would go over 44% of your income (TDS).",
  down: "Your down payment sets the limit: a higher price would need a bigger minimum down payment than you have.",
  income: "Your income doesn’t cover housing costs and debts under the lender limits yet.",
} as const;

export default function MortgageAffordabilityPage() {
  const { state: s, set, reset, shareUrl } = useUrlState(DEFAULTS, CODECS);

  const view = useMemo(() => {
    const years = Number(s.y);
    const rate = s.r / 100;
    const input: AffordabilityInput = {
      income: s.i,
      debts: s.db,
      cardBalance: s.cb,
      down: s.d,
      rate,
      years,
      propertyTax: s.tx,
      heat: s.h,
      condo: s.cf,
      firstTime: s.ft,
      newBuild: s.nb,
    };
    const base = affordability(input);
    const debtsTotal = monthlyDebts(input);
    const payoff = Math.min(debtsTotal, s.po ?? debtsTotal);
    const moreDown = affordability({ ...input, down: input.down + 10_000 });
    const lessDebt = affordability({ ...input, debts: Math.max(0, debtsTotal - payoff), cardBalance: 0 });
    const longer = years === 30 ? null : affordability({ ...input, years: 30 });
    const atRate = (shift: number) => affordability({ ...input, rate: Math.max(0, rate + shift) });
    const scenarios = {
      better: atRate(R.scenarios.affordabilityRate.better),
      tough: atRate(R.scenarios.affordabilityRate.tough),
    };
    return { input, years, rate, base, debtsTotal, payoff, moreDown, lessDebt, longer, scenarios };
  }, [s]);

  const { base } = view;
  const qRate = qualifyingRate(view.rate);
  const eligible30 = s.ft || s.nb;
  const amortError =
    s.y === "30" && !eligible30
      ? "An insured 30-year mortgage (less than 20% down) is only for first-time buyers or new builds. Results below only count prices where you’d have 20% down."
      : undefined;
  const autoTax = (base.maxPrice * R.propertyTaxRate) / 12;
  const monthlyIncome = s.i / 12;

  const heroSentence = base.qualifies
    ? `You could qualify for a home up to ${money(base.maxPrice)} with ${money(s.d)} down — a ${money(base.maxMortgage)} mortgage at about ${money(base.paymentContract)}/month.`
    : s.d <= 0
      ? "Enter a down payment to see the highest price you could qualify for."
      : "With these numbers you wouldn’t qualify for a mortgage yet. Try a lower rate, a longer amortization or paying down a debt.";

  const comfortSentence =
    base.zone === "comfortable"
      ? `At the maximum price, housing costs would be ${percent(base.comfortShare)} of your gross income — comfortable.`
      : `At the maximum price, housing costs would be ${percent(base.comfortShare)} of your gross income. A comfortable price (housing at or under ${percent(R.comfortLimit)}) is about ${money(base.comfortablePrice)}.`;

  const gain = (next: number) => Math.round(next - base.maxPrice);
  const gainText = (g: number) => (g > 0 ? `+${money(g)}` : "No change");
  const downGain = gain(view.moreDown.maxPrice);
  const debtGain = gain(view.lessDebt.maxPrice);
  const longGain = view.longer ? gain(view.longer.maxPrice) : 0;

  const pdfSummary = [
    heroSentence,
    `Income ${money(s.i)} a year, monthly debts ${money(view.debtsTotal)}, down payment ${money(s.d)}.`,
    `Contract rate ${rate2(view.rate)}; you must qualify at ${rate2(qRate)} (stress test). ${view.years}-year amortization.`,
    `Maximum mortgage ${money(base.maxMortgage)}${base.premium > 0 ? ` including a ${money(base.premium)} CMHC premium` : ""}.`,
    `GDS ${percent(base.gds)} (limit 39%), TDS ${percent(base.tds)} (limit 44%).`,
    comfortSentence,
    base.qualifies ? BINDING_TEXT[base.binding] : "",
  ].filter(Boolean);

  const inputs = (
    <>
      <FieldGroup title="Income and debts">
        <CurrencyInput
          label="Household income (yearly, before tax)"
          help="Gross income of everyone on the mortgage, before tax and deductions."
          value={s.i}
          onChange={(v) => set("i", v)}
          max={10_000_000}
        />
        <CurrencyInput
          label="Monthly debt payments"
          help="Car loans, student loans, lines of credit and support payments, per month. Don’t include rent or the mortgage you’re applying for."
          value={s.db}
          onChange={(v) => set("db", v)}
          max={100_000}
        />
        <CurrencyInput
          label="Credit card balances"
          help={`Lenders count ${percent(R.cardPaymentRate)} of your total card balance as a monthly payment, even if you pay in full.`}
          value={s.cb}
          onChange={(v) => set("cb", v)}
          max={1_000_000}
          helper={
            s.cb > 0
              ? `Counts as ${cents(s.cb * R.cardPaymentRate)}/month (${percent(R.cardPaymentRate)} of the balance).`
              : `Lenders count ${percent(R.cardPaymentRate)} of the balance each month.`
          }
        />
      </FieldGroup>
      <FieldGroup title="The mortgage">
        <CurrencyInput
          label="Down payment"
          help="Cash you’ll put down. The minimum is 5% of the first $500,000, 10% of the rest up to $1.5 million, and 20% at $1.5 million or more."
          value={s.d}
          onChange={(v) => set("d", v)}
          max={20_000_000}
        />
        <PercentInput
          label="Mortgage rate"
          help="The rate you expect to get. You must qualify at the higher of this rate plus 2% or 5.25% (the stress test)."
          value={s.r}
          onChange={(v) => set("r", v)}
          max={25}
          helper={`You’d qualify at ${rate2(qRate)}.`}
        />
        <Segmented
          label="Amortization"
          help="Years to pay off the mortgage. 30 years is allowed with less than 20% down only for first-time buyers or new builds."
          value={s.y}
          onChange={(v) => set("y", v)}
          options={[
            { value: "25", label: "25 years" },
            { value: "30", label: "30 years" },
          ]}
        />
        {amortError && (
          <p className="field-error" role="alert">
            {amortError}
          </p>
        )}
        <YesNo
          label="First-time buyer?"
          help="You haven’t owned a home you lived in during the last 4 years. Allows a 30-year insured mortgage."
          value={s.ft}
          onChange={(v) => set("ft", v)}
        />
        <YesNo
          label="Buying a new build?"
          help="A newly built home that no one has lived in. Also allows a 30-year insured mortgage."
          value={s.nb}
          onChange={(v) => set("nb", v)}
        />
      </FieldGroup>
      <FieldGroup title="Monthly housing costs">
        <OptionalCurrencyInput
          label="Property tax (monthly)"
          help={`Left blank, we estimate ${percent(R.propertyTaxRate)} of the price a year and update it as the price changes. Type your own to override.`}
          value={s.tx}
          onChange={(v) => set("tx", v)}
          max={100_000}
          placeholder={`Auto: ${money(autoTax)}`}
          helper={
            s.tx === null
              ? `Estimated at ${money(autoTax)}/month (${percent(R.propertyTaxRate)} of ${money(base.maxPrice)} a year).`
              : "Clear the field to go back to the estimate."
          }
        />
        <CurrencyInput
          label="Heating (monthly)"
          help="Lenders usually assume about $150 a month."
          value={s.h}
          onChange={(v) => set("h", v)}
          max={10_000}
        />
        <CurrencyInput
          label="Condo fees (monthly)"
          help="Half of condo fees count in the lender ratios. Leave at $0 for a freehold home."
          value={s.cf}
          onChange={(v) => set("cf", v)}
          max={20_000}
          helper={s.cf > 0 ? `${money(s.cf * R.condoShare)}/month is counted.` : undefined}
        />
      </FieldGroup>
      <FieldGroup title="What-if: pay off a debt">
        <OptionalCurrencyInput
          label="Monthly payment you’d clear"
          help="Used in “What would increase my budget?”. Leave blank to test clearing all your monthly debts."
          value={s.po}
          onChange={(v) => set("po", v)}
          max={100_000}
          placeholder={`All: ${money(view.debtsTotal)}`}
          helper={view.debtsTotal > 0 ? `Your monthly debts total ${cents(view.debtsTotal)}.` : "You have no monthly debts entered."}
        />
      </FieldGroup>
    </>
  );

  const zoneName = { comfortable: "Comfortable", stretch: "Stretch", maximum: "Maximum" }[base.zone];

  const results = (
    <>
      <ResultCard heading="The most you could afford" sentence={heroSentence} hero>
        <div className="m-hero-figure">
          <strong>{money(base.maxPrice)}</strong>
          <span>maximum home price</span>
        </div>
        <StatGrid
          items={[
            {
              label: "Maximum mortgage",
              value: money(base.maxMortgage),
              sub: base.premium > 0 ? `incl. ${money(base.premium)} CMHC premium` : "no insurance needed",
              help: "The price minus your down payment, plus the CMHC premium when you put down less than 20%.",
            },
            {
              label: `Payment at ${rate2(view.rate)}`,
              value: cents(base.paymentContract),
              sub: "per month, principal and interest",
              help: "What you’d actually pay each month at the rate you entered.",
              strong: true,
            },
            {
              label: `Stress-test payment at ${rate2(base.qualifyingRate)}`,
              value: cents(base.paymentQualifying),
              sub: "used only to qualify",
              help: "Lenders check that you could afford the payment at the qualifying rate. You don’t pay this amount.",
            },
            {
              label: "Property tax used",
              value: money(base.propertyTax),
              sub: s.tx === null ? "per month · estimated" : "per month · your figure",
            },
          ]}
        />
        {base.qualifies && <p className="helper">{BINDING_TEXT[base.binding]}</p>}
      </ResultCard>

      <ResultCard
        heading="Lender limits"
        sentence={`At the maximum price, your housing costs are ${percent(base.gds)} of income (limit 39%) and all debts are ${percent(base.tds)} (limit 44%), at the ${rate2(base.qualifyingRate)} qualifying rate.`}
      >
        <div className="m-gauges">
          <Gauge
            label="Gross debt service (GDS)"
            short="GDS"
            value={base.gds}
            limit={R.gdsLimit}
            help="Stress-test payment + property tax + heat + half of condo fees, as a share of gross monthly income."
          />
          <Gauge
            label="Total debt service (TDS)"
            short="TDS"
            value={base.tds}
            limit={R.tdsLimit}
            help="GDS costs plus all your other monthly debt payments, as a share of gross monthly income."
          />
        </div>
      </ResultCard>

      <ResultCard
        heading="How comfortable is it?"
        sentence={comfortSentence}
        tone={base.zone === "comfortable" ? "good" : "warn"}
      >
        <p>
          <span className={`m-zone ${base.zone}`}>{zoneName}</span>
        </p>
        <ComfortMeter share={base.comfortShare} comfort={R.comfortLimit} max={R.gdsLimit} zone={base.zone} />
        <StatGrid
          items={[
            {
              label: "Housing costs at your rate",
              value: money(base.housingAtContract),
              sub: "per month: payment, tax, heat, condo",
              help: "The real monthly cost at your contract rate, not the stress-test rate.",
            },
            { label: "Gross monthly income", value: money(monthlyIncome) },
            {
              label: "Comfortable price",
              value: money(base.comfortablePrice),
              sub: `housing ≤ ${percent(R.comfortLimit)} of income`,
              strong: true,
            },
          ]}
          columns={3}
        />
      </ResultCard>

      <ResultCard
        heading="What would increase my budget?"
        sentence={
          Math.max(downGain, debtGain, longGain) > 0
            ? `The biggest lift here is ${
                [
                  { g: downGain, t: "adding $10,000 to your down payment" },
                  { g: debtGain, t: "paying off a debt" },
                  { g: longGain, t: "a 30-year amortization" },
                ].reduce((a, b) => (b.g > a.g ? b : a)).t
              } (${money(Math.max(downGain, debtGain, longGain))} more).`
            : "None of these changes would raise your maximum price with the numbers you entered."
        }
      >
        <ul className="m-levers">
          <li>
            <div>
              <strong>Add $10,000 to your down payment</strong>
              <p className="helper">Raises the price you can reach and may lower or remove the CMHC premium.</p>
            </div>
            <span className={`m-lever-gain${downGain > 0 ? "" : " none"}`}>{gainText(downGain)}</span>
          </li>
          <li>
            <div>
              <strong>Pay off {view.payoff > 0 ? `${money(view.payoff)}/month of debt` : "a debt"}</strong>
              <p className="helper">
                {view.debtsTotal <= 0
                  ? "You have no monthly debts entered."
                  : base.binding === "tds" || debtGain > 0
                    ? "Clearing debts frees up room under the 44% TDS limit."
                    : "No change: your housing costs (GDS), not your debts, set the limit."}
              </p>
            </div>
            <span className={`m-lever-gain${debtGain > 0 ? "" : " none"}`}>{gainText(debtGain)}</span>
          </li>
          <li>
            <div>
              <strong>Choose a 30-year amortization</strong>
              <p className="helper">
                {!view.longer
                  ? "You’re already using 30 years."
                  : eligible30
                    ? "Lower payments let you qualify for more, but you pay more interest over time."
                    : "With less than 20% down, 30 years is only for first-time buyers or new builds — it helps you only if you put 20% or more down."}
              </p>
            </div>
            <span className={`m-lever-gain${longGain > 0 ? "" : " none"}`}>{view.longer ? gainText(longGain) : "—"}</span>
          </li>
        </ul>
      </ResultCard>

      <ScenarioTiles
        heading="If rates change"
        sentence={`A rate ${percent(Math.abs(R.scenarios.affordabilityRate.tough))} higher would cut your maximum price to ${money(view.scenarios.tough.maxPrice)}; ${percent(Math.abs(R.scenarios.affordabilityRate.better))} lower would raise it to ${money(view.scenarios.better.maxPrice)}.`}
        upIsGood
        tiles={[
          {
            kind: "better",
            label: `Rate 0.5% lower (${rate2(Math.max(0, view.rate + R.scenarios.affordabilityRate.better))})`,
            value: money(view.scenarios.better.maxPrice),
            sub: "maximum price",
          },
          { kind: "typical", label: `As entered (${rate2(view.rate)})`, value: money(base.maxPrice), sub: "maximum price" },
          {
            kind: "tough",
            label: `Rate 1% higher (${rate2(view.rate + R.scenarios.affordabilityRate.tough)})`,
            value: money(view.scenarios.tough.maxPrice),
            sub: "maximum price",
          },
        ]}
      />

      <Tip title="Qualifying isn’t the same as comfortable">
        <p>
          Lenders approve up to the limits, but many households feel best when housing costs stay under about 28% of
          gross income. Leave room for savings, child care and repairs.
        </p>
      </Tip>
    </>
  );

  return (
    <MortgageShell
      calc="affordability"
      onReset={reset}
      shareUrl={shareUrl}
      inputs={inputs}
      results={results}
      summary={{
        calculator: "affordability",
        income: s.i,
        monthlyDebts: view.debtsTotal,
        down: s.d,
        rate: Math.min(0.3, view.rate),
        maxPrice: base.maxPrice,
        maxMortgage: base.maxMortgage,
        payment: base.paymentContract,
        zone: base.zone,
      }}
      pdf={{ title: "Mortgage Affordability Calculator", summary: pdfSummary, notes: [] }}
    />
  );
}
