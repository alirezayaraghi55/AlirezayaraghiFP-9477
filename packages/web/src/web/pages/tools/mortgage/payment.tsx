import { useMemo } from "react";
import { MortgageShell, ResultCard, ScenarioTiles, StatGrid, Tip } from "../../../components/tools/mortgage/frame";
import { AmortTable } from "../../../components/tools/mortgage/charts";
import { CurrencyInput, FieldGroup, NumberField, PercentInput, Segmented, YesNo } from "../../../components/tools/mortgage/fields";
import { cents, rate2 } from "../../../components/tools/mortgage/format";
import { DonutCard, MoneyChart } from "../../../components/tools/charts";
import { money, percent } from "../../../components/tools/controls";
import { booleanCodec, enumCodec, numberCodec, useUrlState, type Codecs } from "../../../hooks/useUrlState";
import {
  buildSchedule,
  FREQUENCIES,
  FREQUENCY_KEYS,
  formatYearsMonths,
  regularPayment,
  scheduleAt,
  yearsMonths,
  type Compounding,
  type Frequency,
} from "../../../lib/finance/mortgage-math";
import { mortgageInsurance, type Province } from "../../../lib/finance/mortgage-insurance";
import { MORTGAGE_RULES as R } from "../../../lib/finance/mortgage-rules";
import { COLORS } from "../../../lib/constants";

type State = {
  p: number;
  dm: "pct" | "amt";
  dp: number;
  d: number;
  y: "25" | "30";
  r: number;
  rt: "fixed" | "variable";
  c: Compounding;
  t: number;
  f: Frequency;
  pv: Province;
  ft: boolean;
  nb: boolean;
  ls: number;
  pi: number;
};

const DEFAULTS: State = {
  p: 1_000_000,
  dm: "pct",
  dp: 20,
  d: 200_000,
  y: "25",
  r: 5,
  rt: "fixed",
  c: "semi-annual",
  t: 5,
  f: "monthly",
  pv: "ON",
  ft: false,
  nb: false,
  ls: 0,
  pi: 0,
};

const CODECS: Codecs<State> = {
  p: numberCodec(10_000, 20_000_000),
  dm: enumCodec(["pct", "amt"] as const),
  dp: numberCodec(0, 100),
  d: numberCodec(0, 20_000_000),
  y: enumCodec(["25", "30"] as const),
  r: numberCodec(0, 25),
  rt: enumCodec(["fixed", "variable"] as const),
  c: enumCodec(["semi-annual", "monthly"] as const),
  t: numberCodec(1, 10),
  f: enumCodec(FREQUENCY_KEYS),
  pv: enumCodec(["ON", "QC", "SK", "other"] as const),
  ft: booleanCodec,
  nb: booleanCodec,
  ls: numberCodec(0, 20),
  pi: numberCodec(0, 100),
};

const PROVINCES = [
  { value: "ON", label: "Ontario" },
  { value: "QC", label: "Quebec" },
  { value: "SK", label: "Sask." },
  { value: "other", label: "Other" },
] as const;

export default function MortgagePaymentPage() {
  const { state: s, set, patch, reset, shareUrl } = useUrlState(DEFAULTS, CODECS);

  const view = useMemo(() => {
    const price = s.p;
    const entered = s.dm === "pct" ? Math.round(price * s.dp) / 100 : Math.min(s.d, price);
    const chosenYears = Number(s.y);
    const check = mortgageInsurance({ price, down: entered, years: chosenYears, firstTime: s.ft, newBuild: s.nb, province: s.pv });
    const down = check.belowMinimum ? check.minDown : entered;
    const years = check.amortIneligible ? 25 : chosenYears;
    const ins = mortgageInsurance({ price, down, years, firstTime: s.ft, newBuild: s.nb, province: s.pv });
    const principal = ins.loan + ins.premium;
    const compounding: Compounding = s.rt === "variable" ? s.c : "semi-annual";
    const annualRate = s.r / 100;
    const args = { principal, annualRate, years, frequency: s.f, compounding };
    const payment = regularPayment(args);
    const base = buildSchedule(args);
    const hasExtras = s.ls > 0 || s.pi > 0;
    const plan = hasExtras ? buildSchedule({ ...args, lumpSumPct: s.ls / 100, increasePct: s.pi / 100 }) : base;
    const perYear = FREQUENCIES[s.f].perYear;
    const termPeriods = Math.round(s.t * perYear);
    const atTerm = scheduleAt(plan, termPeriods);
    const remainingYears = Math.max(1, years - s.t);
    const renewalAt = (shift: number) =>
      regularPayment({
        principal: atTerm.balance,
        annualRate: Math.max(0, annualRate + shift),
        years: remainingYears,
        frequency: s.f,
        compounding,
      });
    const sooner = hasExtras ? yearsMonths(Math.max(0, base.periods - plan.periods), perYear) : null;
    const saved = hasExtras ? Math.max(0, base.totalInterest - plan.totalInterest) : 0;
    return {
      price,
      entered,
      down,
      chosenYears,
      years,
      check,
      ins,
      principal,
      payment,
      base,
      plan,
      hasExtras,
      atTerm,
      remainingYears,
      renewal: { better: renewalAt(R.scenarios.paymentRenewal.better), typical: renewalAt(0), tough: renewalAt(R.scenarios.paymentRenewal.tough) },
      sooner,
      saved,
      annualRate,
    };
  }, [s]);

  const freq = FREQUENCIES[s.f];
  const freqName = freq.label.toLowerCase();
  const downPct = view.price > 0 ? view.down / view.price : 0;
  const minDownText = money(Math.ceil(view.check.minDown));
  const downError = view.check.belowMinimum
    ? `The minimum down payment on a ${money(view.price)} home is ${minDownText}${view.price >= R.insuredPriceCap ? " (20% at $1.5 million or more)" : ""}. Results below use ${minDownText} until you raise it.`
    : undefined;
  const amortError = view.check.amortIneligible
    ? "A 30-year insured mortgage (less than 20% down) is only available to first-time buyers or for a new build. Results below use 25 years until you change this."
    : undefined;

  const heroSentence = `Your ${freqName} payment would be ${cents(view.payment)} on a ${money(view.principal)} mortgage at ${rate2(view.annualRate)} over ${view.years} years.`;
  const balanceData = [
    { year: 0, owing: view.principal, ...(view.hasExtras ? { without: view.principal } : {}) },
    ...Array.from({ length: Math.max(view.base.years.length, view.plan.years.length) }, (_, i) => ({
      year: i + 1,
      owing: view.plan.years[i]?.balance ?? 0,
      ...(view.hasExtras ? { without: view.base.years[i]?.balance ?? 0 } : {}),
    })),
  ];
  const renewalDiff = view.renewal.typical - view.payment;

  const pdfSummary = [
    heroSentence,
    `Home price ${money(view.price)}, down payment ${money(view.down)} (${percent(downPct)}).`,
    `Mortgage ${money(view.ins.loan)}${view.ins.premium > 0 ? ` + CMHC premium ${cents(view.ins.premium)} = ${cents(view.principal)}` : ""}.`,
    ...(view.ins.premiumTax > 0 ? [`Sales tax on the premium, due in cash at closing: ${cents(view.ins.premiumTax)}.`] : []),
    `${s.rt === "fixed" ? "Fixed" : "Variable"} rate ${rate2(view.annualRate)}, ${s.t}-year term, ${view.years}-year amortization, ${freq.label} payments.`,
    `Interest over the ${s.t}-year term: ${money(view.atTerm.interest)}. Balance at the end of the term: ${money(view.atTerm.balance)}.`,
    `Interest over the full amortization: ${money(view.plan.totalInterest)}.`,
    ...(view.hasExtras && view.sooner
      ? [`With your extra payments you'd be mortgage-free ${formatYearsMonths(view.sooner) || "about the same time"} sooner, saving ${money(view.saved)} in interest.`]
      : []),
  ];

  const inputs = (
    <>
      <FieldGroup title="The home">
        <CurrencyInput
          label="Home price"
          help="The purchase price of the home."
          value={s.p}
          onChange={(v) => set("p", v)}
          min={10_000}
          max={20_000_000}
        />
        <Segmented
          label="Enter down payment as"
          help="Choose whether to type your down payment as a dollar amount or as a percentage of the price."
          value={s.dm}
          onChange={(v) =>
            v === "amt"
              ? patch({ dm: v, d: Math.round(view.entered) })
              : patch({ dm: v, dp: view.price > 0 ? Math.round((view.entered / view.price) * 10000) / 100 : 20 })
          }
          options={[
            { value: "pct", label: "Percent" },
            { value: "amt", label: "Dollars" },
          ]}
        />
        {s.dm === "pct" ? (
          <PercentInput
            label="Down payment"
            help="The share of the price you pay up front. Under 20% needs mortgage default insurance (CMHC)."
            value={s.dp}
            onChange={(v) => set("dp", v)}
            max={100}
            helper={`${money(view.entered)} · minimum ${minDownText}`}
            error={downError}
          />
        ) : (
          <CurrencyInput
            label="Down payment"
            help="The cash you pay up front. Under 20% of the price needs mortgage default insurance (CMHC)."
            value={s.d}
            onChange={(v) => set("d", v)}
            max={20_000_000}
            helper={`${percent(view.price > 0 ? view.entered / view.price : 0)} of the price · minimum ${minDownText}`}
            error={downError}
          />
        )}
        <YesNo
          label="First-time buyer"
          help="First-time buyers can get a 30-year insured mortgage."
          value={s.ft}
          onChange={(v) => set("ft", v)}
        />
        <YesNo
          label="New build"
          help="A newly built home that no one has lived in. New builds can also get a 30-year insured mortgage."
          value={s.nb}
          onChange={(v) => set("nb", v)}
        />
        <Segmented
          label="Province"
          help="Ontario, Quebec and Saskatchewan charge sales tax on the CMHC premium. It must be paid in cash at closing."
          value={s.pv}
          onChange={(v) => set("pv", v)}
          options={PROVINCES}
          columns={2}
        />
      </FieldGroup>
      <FieldGroup title="The mortgage">
        <PercentInput
          label="Interest rate"
          help="The annual rate your lender offers. Fixed rates in Canada compound twice a year."
          value={s.r}
          onChange={(v) => set("r", v)}
          max={25}
        />
        <Segmented
          label="Rate type"
          help="Fixed stays the same for the term. Variable moves with the lender’s prime rate."
          value={s.rt}
          onChange={(v) => set("rt", v)}
          options={[
            { value: "fixed", label: "Fixed" },
            { value: "variable", label: "Variable" },
          ]}
        />
        {s.rt === "variable" && (
          <Segmented
            label="Variable rate compounding"
            help="Most Canadian variable mortgages compound twice a year, like fixed ones. Some lenders compound monthly, which costs slightly more. Check your mortgage documents."
            value={s.c}
            onChange={(v) => set("c", v)}
            options={[
              { value: "semi-annual", label: "Twice a year" },
              { value: "monthly", label: "Monthly" },
            ]}
          />
        )}
        <Segmented
          label="Amortization"
          help="The total years to pay off the mortgage. A longer amortization lowers the payment but adds interest."
          value={s.y}
          onChange={(v) => set("y", v)}
          options={[
            { value: "25", label: "25 years" },
            { value: "30", label: "30 years" },
          ]}
          helper={amortError ? undefined : view.ins.insured && s.y === "30" ? "A 30-year insured mortgage adds 0.20% to the CMHC premium." : undefined}
        />
        {amortError && (
          <p className="field-error" role="alert">
            {amortError}
          </p>
        )}
        <NumberField
          label="Term"
          help="How long your rate is locked in before you renew. The most common term is 5 years."
          value={s.t}
          onChange={(v) => set("t", Math.round(v))}
          min={1}
          max={10}
          suffix=" years"
        />
        <Segmented
          label="Payment frequency"
          help="Accelerated payments are your monthly payment split in two (or four), paid every two weeks (or weekly). You make the equivalent of one extra monthly payment a year, so you pay off sooner."
          value={s.f}
          onChange={(v) => set("f", v)}
          options={FREQUENCY_KEYS.map((k) => ({ value: k, label: FREQUENCIES[k].label }))}
          columns={2}
        />
      </FieldGroup>
      <FieldGroup title="Extra payments (optional)">
        <PercentInput
          label="Yearly lump sum"
          help="An extra payment on each mortgage anniversary, as a percentage of the original mortgage. Many lenders allow 10–20% a year without penalty."
          value={s.ls}
          onChange={(v) => set("ls", v)}
          max={20}
          helper={s.ls > 0 ? `${money((view.principal * s.ls) / 100)} each year` : "Leave at 0% for none."}
        />
        <PercentInput
          label="Increase each payment by"
          help="Pay more than the required amount every time. Many lenders allow increases of up to 100%."
          value={s.pi}
          onChange={(v) => set("pi", v)}
          max={100}
          helper={s.pi > 0 ? `${cents(view.plan.payment)} per payment` : "Leave at 0% for none."}
        />
      </FieldGroup>
    </>
  );

  const termLabel = `${s.t}-year term`;
  const results = (
    <>
      <ResultCard heading="Your payment" sentence={heroSentence} hero>
        <div className="m-hero-figure">
          <strong>{cents(view.payment)}</strong>
          <span>{freq.label.toLowerCase()} · every {freq.per}</span>
        </div>
        <StatGrid
          items={[
            {
              label: "Total mortgage",
              value: money(view.principal),
              sub: view.ins.premium > 0 ? `incl. ${money(view.ins.premium)} CMHC premium` : "no insurance needed",
              help: "The amount you borrow: the price minus your down payment, plus the CMHC premium when your down payment is under 20%.",
            },
            {
              label: `Interest over the ${termLabel}`,
              value: money(view.atTerm.interest),
              help: "Interest paid before your first renewal, at the rate you entered.",
            },
            {
              label: `Balance after the ${termLabel}`,
              value: money(view.atTerm.balance),
              help: "What you’ll still owe when the term ends and you renew.",
            },
            {
              label: "Interest over the full amortization",
              value: money(view.plan.totalInterest),
              help: "Total interest if the rate stayed the same until the mortgage is paid off.",
            },
          ]}
        />
      </ResultCard>

      {view.ins.insured && (
        <ResultCard
          heading="Mortgage default insurance (CMHC)"
          sentence={`With ${percent(downPct)} down, a ${percent(view.ins.rate)} premium of ${cents(view.ins.premium)} is added to your mortgage${view.ins.premiumTax > 0 ? `, and ${cents(view.ins.premiumTax)} sales tax is due in cash at closing` : ""}.`}
          tone="warn"
        >
          <StatGrid
            items={[
              { label: "Premium rate", value: percent(view.ins.rate), help: "Set by the loan-to-value ratio. A 30-year amortization adds 0.20%." },
              { label: "Premium (added to the mortgage)", value: cents(view.ins.premium) },
              {
                label: "Sales tax on premium",
                value: view.ins.premiumTax > 0 ? cents(view.ins.premiumTax) : "None",
                sub: view.ins.premiumTax > 0 ? "cash due at closing" : "not charged in this province",
                help: "Ontario (8%), Quebec (9%) and Saskatchewan (6%) charge sales tax on the premium. It can’t be added to the mortgage.",
                strong: view.ins.premiumTax > 0,
              },
            ]}
            columns={3}
          />
        </ResultCard>
      )}

      {view.hasExtras && view.sooner && (
        <ResultCard
          heading="Your extra payments"
          sentence={
            view.saved > 0
              ? `You'd be mortgage-free ${formatYearsMonths(view.sooner) || "a little"} sooner, saving ${money(view.saved)} in interest.`
              : "These extra payments are too small to change your payoff date."
          }
          tone="good"
        >
          <StatGrid
            items={[
              { label: "Paid off in", value: formatYearsMonths(yearsMonths(view.plan.periods, freq.perYear)) },
              { label: "Without extras", value: formatYearsMonths(yearsMonths(view.base.periods, freq.perYear)) },
              { label: "Interest saved", value: money(view.saved), strong: true },
            ]}
            columns={3}
          />
        </ResultCard>
      )}

      <DonutCard
        title="Where your payments go"
        items={[
          { label: "Principal", value: view.principal, color: COLORS.invested },
          { label: "Interest", value: view.plan.totalInterest, color: COLORS.growth },
        ]}
        total={view.principal + view.plan.totalInterest}
        centreLabel="Total paid"
      />

      <MoneyChart
        title="Mortgage balance over time"
        data={balanceData}
        xKey="year"
        xLabel="Year"
        unitLabel="Balance owing · CAD"
        series={[
          { key: "owing", label: view.hasExtras ? "With extra payments" : "Balance owing", color: COLORS.balance, type: "area" },
          ...(view.hasExtras ? [{ key: "without", label: "Without extras", color: "#64748B", type: "line" as const, dash: "6 4" }] : []),
        ]}
        references={[{ x: s.t, label: "Renewal" }]}
      />

      <AmortTable rows={view.plan.years} prepaid={s.ls > 0} />

      <ScenarioTiles
        heading="Your payment at renewal"
        sentence={`If rates are the same in ${s.t} years, your payment would be ${cents(view.renewal.typical)}${Math.abs(renewalDiff) >= 0.5 ? ` (${renewalDiff < 0 ? "down" : "up"} ${money(Math.abs(renewalDiff))})` : ""} on the ${money(view.atTerm.balance)} left over ${view.remainingYears} years.`}
        tiles={[
          { kind: "better", label: `Rates 1% lower (${rate2(Math.max(0, view.annualRate - 0.01))})`, value: cents(view.renewal.better), sub: `per ${freq.per}` },
          { kind: "typical", label: `Same rate (${rate2(view.annualRate)})`, value: cents(view.renewal.typical), sub: `per ${freq.per}` },
          { kind: "tough", label: `Rates 2% higher (${rate2(view.annualRate + 0.02)})`, value: cents(view.renewal.tough), sub: `per ${freq.per}` },
        ]}
      />

      <Tip title="Accelerated payments pay off faster">
        <p>
          Accelerated bi-weekly payments are half your monthly payment every two weeks. That adds up to one extra
          monthly payment a year, which usually takes about 3 years off a 25-year mortgage.
        </p>
      </Tip>
    </>
  );

  return (
    <MortgageShell
      calc="payment"
      onReset={reset}
      shareUrl={shareUrl}
      inputs={inputs}
      results={results}
      summary={{
        calculator: "payment",
        price: view.price,
        down: view.down,
        rate: Math.min(0.3, view.annualRate),
        years: view.years,
        frequency: s.f,
        payment: view.payment,
        totalMortgage: view.principal,
        premium: view.ins.premium,
        firstTime: s.ft,
      }}
      pdf={{ title: "Mortgage Payment Calculator", summary: pdfSummary, notes: [] }}
    />
  );
}
