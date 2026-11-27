import { useMemo } from "react";
import { Plus, Star, Trash2 } from "lucide-react";
import { MortgageShell, ResultCard, StatGrid, Tip } from "../../../components/tools/mortgage/frame";
import {
  CurrencyInput,
  FieldGroup,
  NumberField,
  NumericField,
  OptionalCurrencyInput,
  PercentInput,
  Segmented,
} from "../../../components/tools/mortgage/fields";
import { cents, rate2, signedMoney, yearsText } from "../../../components/tools/mortgage/format";
import { MoneyChart } from "../../../components/tools/charts";
import { money } from "../../../components/tools/controls";
import {
  enumCodec,
  numberCodec,
  optionalNumberCodec,
  useUrlState,
  type Codecs,
} from "../../../hooks/useUrlState";
import {
  FREQUENCIES,
  FREQUENCY_KEYS,
  formatYearsMonths,
  yearsMonths,
  type Compounding,
  type Frequency,
} from "../../../lib/finance/mortgage-math";
import { renewal, type RateType, type RenewalOffer } from "../../../lib/finance/mortgage-renewal";
import { MORTGAGE_RULES as R } from "../../../lib/finance/mortgage-rules";
import { COLORS } from "../../../lib/constants";

type State = {
  b: number;
  cr: number;
  cp: number | null;
  ry: number;
  f: Frequency;
  vc: Compounding;
  na: number | null;
  n: number;
  r1: number;
  t1: number;
  k1: RateType;
  r2: number;
  t2: number;
  k2: RateType;
  r3: number;
  t3: number;
  k3: RateType;
};

const DEFAULTS: State = {
  b: 500_000,
  cr: 2,
  cp: null,
  ry: 25,
  f: "monthly",
  vc: "semi-annual",
  na: null,
  n: 1,
  r1: 4.6,
  t1: 5,
  k1: "fixed",
  r2: 4.3,
  t2: 3,
  k2: "fixed",
  r3: 4.9,
  t3: 5,
  k3: "variable",
};

const rateType = enumCodec(["fixed", "variable"] as const);
const CODECS: Codecs<State> = {
  b: numberCodec(1_000, 20_000_000),
  cr: numberCodec(0, 25),
  cp: optionalNumberCodec(0, 1_000_000),
  ry: numberCodec(1, 35),
  f: enumCodec(FREQUENCY_KEYS),
  vc: enumCodec(["semi-annual", "monthly"] as const),
  na: optionalNumberCodec(1, 35),
  n: numberCodec(1, 3),
  r1: numberCodec(0, 25),
  t1: numberCodec(1, 10),
  k1: rateType,
  r2: numberCodec(0, 25),
  t2: numberCodec(1, 10),
  k2: rateType,
  r3: numberCodec(0, 25),
  t3: numberCodec(1, 10),
  k3: rateType,
};

type Slot = 1 | 2 | 3;
const SLOTS: Slot[] = [1, 2, 3];
const offerOf = (s: State, i: Slot) => ({
  rate: s[`r${i}`],
  term: s[`t${i}`],
  type: s[`k${i}`],
});

export default function MortgageRenewalPage() {
  const { state: s, set, patch, reset, shareUrl } = useUrlState(DEFAULTS, CODECS);
  const count = Math.min(3, Math.max(1, Math.round(s.n)));
  const slots = SLOTS.slice(0, count);

  const view = useMemo(() => {
    const used = SLOTS.slice(0, Math.min(3, Math.max(1, Math.round(s.n))));
    const offers: RenewalOffer[] = used.map((i) => {
      const o = offerOf(s, i);
      return { rate: o.rate / 100, term: Math.round(o.term), type: o.type, resetYears: s.na };
    });
    return renewal({
      balance: s.b,
      currentRate: s.cr / 100,
      currentPayment: s.cp,
      remainingYears: s.ry,
      frequency: s.f,
      variableCompounding: s.vc,
      offers,
    });
  }, [s]);

  const freq = FREQUENCIES[s.f];
  const best = view.best;
  const many = view.offers.length > 1;
  const per = freq.per;

  const removeOffer = (slot: Slot) => {
    const next: Partial<State> = { n: count - 1 };
    for (let i = slot; i < count; i++) {
      const from = (i + 1) as Slot;
      const to = i as Slot;
      Object.assign(next, { [`r${to}`]: s[`r${from}`], [`t${to}`]: s[`t${from}`], [`k${to}`]: s[`k${from}`] });
    }
    const last = count as Slot;
    Object.assign(next, { [`r${last}`]: DEFAULTS[`r${last}`], [`t${last}`]: DEFAULTS[`t${last}`], [`k${last}`]: DEFAULTS[`k${last}`] });
    patch(next);
  };

  const shockSentence = (() => {
    if (!best) return "";
    const m = best.monthlyShock;
    const prefix = many ? `With the best offer (${rate2(best.rate)}), your` : "Your";
    if (Math.abs(m) < 0.5) return `${prefix} payment stays about the same at renewal.`;
    return m > 0
      ? `${prefix} payment will rise ${money(m)}/month at renewal — that’s ${money(best.annualShock)} more per year.`
      : `${prefix} payment will drop ${money(-m)}/month at renewal — that’s ${money(-best.annualShock)} less per year.`;
  })();

  const keep = view.keepPayment;
  const keepSentence = !best || !keep
    ? ""
    : !keep.covers || keep.periods === null
      ? `Your current payment of ${cents(view.currentPayment)} wouldn’t even cover the interest at ${rate2(best.rate)}, so the balance would never go down. You’ll need a higher payment.`
      : `Keep paying ${cents(view.currentPayment)} every ${per} at ${rate2(best.rate)} and you’d be mortgage-free in ${formatYearsMonths(yearsMonths(keep.periods, view.perYear))}${
          keep.years !== null && Math.abs(keep.years - s.ry) >= 1 / 12
            ? ` — ${formatYearsMonths(yearsMonths(Math.abs(keep.years - s.ry) * view.perYear, view.perYear))} ${keep.years > s.ry ? "later" : "sooner"} than planned`
            : ""
        }.`;
  const originalSentence =
    best && view.originalDatePayment !== null
      ? `To stay on track to be mortgage-free in ${yearsText(s.ry)}, you’d pay ${cents(view.originalDatePayment)} every ${per} at ${rate2(best.rate)}.`
      : "";

  const chartData = [
    { name: "Today", payment: view.currentPayment },
    ...view.offers.map((o) => ({ name: `Offer ${o.index + 1} (${rate2(o.rate)})`, payment: o.payment })),
  ];

  const pdfSummary = [
    shockSentence,
    `Balance ${money(s.b)} at ${rate2(s.cr / 100)}, ${yearsText(s.ry)} left. Current payment ${cents(view.currentPayment)} ${freq.label.toLowerCase()}${view.currentComputed ? " (worked out)" : ""}.`,
    ...view.offers.map(
      (o) =>
        `Offer ${o.index + 1}: ${rate2(o.rate)} ${o.type}, ${yearsText(o.term)} term — payment ${cents(o.payment)} (${signedMoney(o.monthlyShock)}/month), interest over the term ${money(o.termInterest)}, balance at term end ${money(o.termBalance)}.`,
    ),
    keepSentence,
    originalSentence,
  ].filter(Boolean);

  const inputs = (
    <>
      <FieldGroup title="Your mortgage today">
        <CurrencyInput
          label="Balance at renewal"
          help="What you’ll still owe when your current term ends. Your lender’s renewal letter shows it."
          value={s.b}
          onChange={(v) => set("b", v)}
          min={1_000}
          max={20_000_000}
        />
        <PercentInput
          label="Current rate"
          help="The rate you pay now, before renewal."
          value={s.cr}
          onChange={(v) => set("cr", v)}
          max={25}
        />
        <NumberField
          label="Remaining amortization"
          help="Years left until the mortgage is paid off, as of renewal. Your renewal letter shows it."
          value={s.ry}
          onChange={(v) => set("ry", Math.round(v))}
          min={1}
          max={35}
          suffix=" years"
        />
        <Segmented
          label="Payment frequency"
          help="How often you pay. All payments below use this frequency."
          value={s.f}
          onChange={(v) => set("f", v)}
          options={FREQUENCY_KEYS.map((k) => ({ value: k, label: FREQUENCIES[k].label }))}
          columns={2}
        />
        <OptionalCurrencyInput
          label="Current payment (optional)"
          help="Leave blank and we work it out from your balance, rate and remaining amortization."
          value={s.cp}
          onChange={(v) => set("cp", v)}
          max={1_000_000}
          cents
          placeholder={`Auto: ${cents(view.currentPayment)}`}
          helper={
            s.cp === null
              ? `Worked out as ${cents(view.currentPayment)} ${freq.label.toLowerCase()}.`
              : "Clear the field to work it out instead."
          }
        />
      </FieldGroup>

      <FieldGroup title="Renewal offers">
        {slots.map((slot) => {
          const o = offerOf(s, slot);
          return (
            <div key={slot} className="m-offer-editor">
              <div className="m-offer-editor-head">
                <h4>Offer {slot}</h4>
                {count > 1 && (
                  <button type="button" className="m-icon-button" onClick={() => removeOffer(slot)} aria-label={`Remove offer ${slot}`}>
                    <Trash2 size={16} aria-hidden="true" /> Remove
                  </button>
                )}
              </div>
              <PercentInput
                label={`Offer ${slot} rate`}
                help="The rate in the renewal offer or the quote from another lender."
                value={o.rate}
                onChange={(v) => set(`r${slot}`, v)}
                max={25}
              />
              <NumberField
                label={`Offer ${slot} term`}
                help="How many years the rate is locked in before your next renewal."
                value={o.term}
                onChange={(v) => set(`t${slot}`, Math.round(v))}
                min={1}
                max={10}
                suffix=" years"
              />
              <Segmented
                label={`Offer ${slot} type`}
                help="Fixed rates stay the same for the term. Variable rates move with the lender’s prime rate."
                value={o.type}
                onChange={(v) => set(`k${slot}`, v)}
                options={[
                  { value: "fixed", label: "Fixed" },
                  { value: "variable", label: "Variable" },
                ]}
              />
            </div>
          );
        })}
        {count < 3 && (
          <button type="button" className="m-inline-action" onClick={() => set("n", count + 1)}>
            <Plus size={16} aria-hidden="true" /> Add another offer
          </button>
        )}
      </FieldGroup>

      <FieldGroup title="More options">
        <NumericField
          label="New amortization (optional)"
          help="Some lenders let you reset the amortization at renewal, for example back to 25 years. Leave blank to keep what you have left."
          value={s.na}
          onChange={(v) => set("na", v === null ? null : Math.round(v))}
          optional
          min={1}
          max={35}
          suffix=" years"
          placeholder={`Keep ${yearsText(s.ry)}`}
          helper={s.na === null ? `Offers keep your remaining ${yearsText(s.ry)}.` : "Clear the field to keep your remaining amortization."}
        />
        {slots.some((slot) => offerOf(s, slot).type === "variable") && (
          <Segmented
            label="Variable rate compounding"
            help="Most variable mortgages compound semi-annually like fixed ones; some compound monthly. Check your offer."
            value={s.vc}
            onChange={(v) => set("vc", v)}
            options={[
              { value: "semi-annual", label: "Semi-annual" },
              { value: "monthly", label: "Monthly" },
            ]}
          />
        )}
      </FieldGroup>
    </>
  );

  const results = (
    <>
      {best && (
        <ResultCard heading="Your payment at renewal" sentence={shockSentence} hero>
          <div className="m-hero-figure">
            <strong>{cents(best.payment)}</strong>
            <span>
              {freq.label.toLowerCase()} · {signedMoney(best.diff, true)} vs today’s {cents(view.currentPayment)}
            </span>
          </div>
          <StatGrid
            items={[
              {
                label: "Change per month",
                value: `${signedMoney(best.monthlyShock)}/month`,
                help: "The difference between the new and current payment, converted to a monthly amount.",
                strong: true,
              },
              { label: "Change per year", value: `${signedMoney(best.annualShock)}/year` },
              {
                label: `Interest over the ${yearsText(best.term)} term`,
                value: money(best.termInterest),
              },
              {
                label: "Balance at the end of the term",
                value: money(best.termBalance),
                help: "What you’d owe at your next renewal.",
              },
            ]}
          />
        </ResultCard>
      )}

      <ResultCard
        heading={many ? "Compare your offers" : "Your offer"}
        sentence={
          many && best
            ? `Offer ${best.index + 1} at ${rate2(best.rate)} has the lowest payment: ${cents(best.payment)} every ${per}.`
            : best
              ? `At ${rate2(best.rate)}, you’d pay ${money(best.termInterest)} in interest over the ${yearsText(best.term)} term.`
              : "Add an offer to compare."
        }
      >
        <div className="m-offers">
          {view.offers.map((o) => {
            const isBest = many && best?.index === o.index;
            return (
              <article key={o.index} className={`m-offer${isBest ? " best" : ""}`}>
                {isBest && (
                  <span className="m-best-badge">
                    <Star size={13} aria-hidden="true" /> Lowest payment
                  </span>
                )}
                <h4>
                  Offer {o.index + 1}: {rate2(o.rate)} {o.type}
                </h4>
                <p className="m-offer-payment">{cents(o.payment)}</p>
                <dl>
                  <div>
                    <dt>Per {per}</dt>
                    <dd className={o.diff > 0.004 ? "m-up" : o.diff < -0.004 ? "m-down" : undefined}>{signedMoney(o.diff, true)}</dd>
                  </div>
                  <div>
                    <dt>Per month</dt>
                    <dd className={o.monthlyShock > 0.004 ? "m-up" : o.monthlyShock < -0.004 ? "m-down" : undefined}>
                      {signedMoney(o.monthlyShock)}
                    </dd>
                  </div>
                  <div>
                    <dt>Per year</dt>
                    <dd className={o.annualShock > 0.004 ? "m-up" : o.annualShock < -0.004 ? "m-down" : undefined}>
                      {signedMoney(o.annualShock)}
                    </dd>
                  </div>
                  <div>
                    <dt>Term</dt>
                    <dd>{yearsText(o.term)}</dd>
                  </div>
                  <div>
                    <dt>Interest over term</dt>
                    <dd>{money(o.termInterest)}</dd>
                  </div>
                  <div>
                    <dt>Balance at term end</dt>
                    <dd>{money(o.termBalance)}</dd>
                  </div>
                </dl>
              </article>
            );
          })}
        </div>
      </ResultCard>

      <MoneyChart
        title="Payment today vs each offer"
        data={chartData}
        xKey="name"
        xLabel="Payment"
        unitLabel={`${freq.label} payment · CAD`}
        series={[{ key: "payment", label: `${freq.label} payment`, color: COLORS.invested, type: "bar" }]}
      />

      {best && keep && (
        <ResultCard heading="Keep my payment the same" sentence={keepSentence} tone={keep.covers ? undefined : "bad"}>
          {keep.covers && keep.periods !== null && (
            <StatGrid
              items={[
                { label: "Payment", value: cents(view.currentPayment), sub: `every ${per}` },
                {
                  label: "Amortization needed",
                  value: formatYearsMonths(yearsMonths(keep.periods, view.perYear)),
                  help: "How long it would take to pay off the balance at the best offer’s rate if you keep today’s payment.",
                  strong: true,
                },
                { label: "Planned amortization", value: yearsText(s.ry) },
              ]}
              columns={3}
            />
          )}
        </ResultCard>
      )}

      {best && view.originalDatePayment !== null && (
        <ResultCard heading="Pay it off by the original date" sentence={originalSentence}>
          <StatGrid
            items={[
              { label: "Payment needed", value: cents(view.originalDatePayment), sub: `every ${per}`, strong: true },
              {
                label: "vs the offer payment",
                value: signedMoney(view.originalDatePayment - best.payment, true),
                sub: s.na === null ? "same amortization" : `offer uses ${yearsText(s.na)}`,
              },
              { label: "Mortgage-free in", value: yearsText(s.ry) },
            ]}
            columns={3}
          />
        </ResultCard>
      )}

      <Tip title="A straight switch can skip the stress test">
        <p>
          Moving an uninsured mortgage to another federally regulated lender at renewal, without adding to the balance or
          the amortization, no longer requires the stress test. That makes it easier to shop for a better rate.
        </p>
      </Tip>
      <Tip title={`Start shopping ${R.shopDays} days before your renewal`}>
        <p>
          Most lenders hold a rate for up to {R.shopDays} days. Getting quotes early lets you lock in a rate and still
          take a lower one if rates fall before your renewal date.
        </p>
      </Tip>
    </>
  );

  return (
    <MortgageShell
      calc="renewal"
      onReset={reset}
      shareUrl={shareUrl}
      inputs={inputs}
      results={results}
      summary={{
        calculator: "renewal",
        balance: s.b,
        currentRate: Math.min(0.3, s.cr / 100),
        currentPayment: view.currentPayment,
        bestRate: Math.min(0.3, best?.rate ?? 0),
        newPayment: best?.payment ?? 0,
        monthlyShock: best?.monthlyShock ?? 0,
        offers: Math.max(1, view.offers.length),
      }}
      pdf={{ title: "Mortgage Renewal Calculator", summary: pdfSummary, notes: [] }}
    />
  );
}
