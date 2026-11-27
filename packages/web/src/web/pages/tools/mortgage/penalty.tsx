import { useEffect } from "react";
import { Link } from "wouter";
import { MortgageShell, ResultCard, StatGrid, Tip } from "../../../components/tools/mortgage/frame";
import { CurrencyInput, FieldGroup, NumberField, PercentInput, Segmented } from "../../../components/tools/mortgage/fields";
import { cents, monthsText, rate2, yearsText } from "../../../components/tools/mortgage/format";
import { MoneyChart } from "../../../components/tools/charts";
import { enumCodec, numberCodec, useUrlState, type Codecs } from "../../../hooks/useUrlState";
import { penalty, suggestTerm, type PenaltyInput } from "../../../lib/finance/mortgage-penalty";
import { salePenaltyHref, rememberPenalty } from "../../../lib/mortgage-penalty-transfer";

type State = { b: number; r: number; m: number; t: PenaltyInput["type"]; l: PenaltyInput["lender"]; op: number; cp: number; c: number; nr: number; sc: number; y: number };
const DEFAULTS: State = { b: 400_000, r: 5, m: 30, t: "fixed", l: "monoline", op: 6, cp: 4.5, c: 3.5, nr: 3.5, sc: 0, y: 20 };
const rate = numberCodec(0, 25);
const CODECS: Codecs<State> = {
  b: numberCodec(0, 50_000_000), r: rate, m: numberCodec(0, 120), t: enumCodec(["fixed", "variable"]), l: enumCodec(["bank", "monoline"]),
  op: rate, cp: rate, c: rate, nr: rate, sc: numberCodec(0, 1_000_000), y: numberCodec(1, 35),
};

export default function MortgagePenaltyPage() {
  const { state: s, set, reset, shareUrl } = useUrlState(DEFAULTS, CODECS);
  const months = Math.round(s.m);
  const term = suggestTerm(months);
  const fixed = s.t === "fixed";
  const estimate = penalty({ balance: s.b, contractRate: s.r / 100, monthsRemaining: months, type: s.t, lender: s.l,
    originalPosted: s.op / 100, currentPosted: s.cp / 100, comparisonRate: s.c / 100, newRate: s.nr / 100, switchCosts: s.sc, amortYears: s.y });
  useEffect(() => rememberPenalty(estimate.penalty), [estimate.penalty]);
  const method = estimate.method === "ird" ? "interest rate differential (IRD)" : "three months’ interest";
  const sentence = months ? `Your estimated penalty is ${cents(estimate.penalty)}, based on ${method}.` : "There is no early-break penalty at the end of your term in this estimate.";
  const breakEven = estimate.breakEvenMonth === null ? "No break-even before renewal" : estimate.breakEvenMonth === 0 ? "No upfront cost to recover" : `Break-even in ${monthsText(estimate.breakEvenMonth)}`;
  const switchSentence = estimate.savings >= 0
    ? `Switching to ${rate2(s.nr / 100)} could save ${cents(estimate.savings)} in interest before renewal, against ${cents(estimate.penalty + s.sc)} in upfront costs. ${breakEven}.`
    : `Switching to ${rate2(s.nr / 100)} could cost ${cents(-estimate.savings)} more in interest, before the penalty and fees. ${breakEven}.`;
  return <MortgageShell calc="penalty" onReset={reset} shareUrl={shareUrl}
    inputs={<>
      <FieldGroup title="Current mortgage">
        <CurrencyInput label="Mortgage balance" help="The principal you still owe today, before fees and penalties." value={s.b} onChange={(v) => set("b", v)} max={50_000_000} />
        <PercentInput label="Contract rate" help="The rate you pay on your mortgage today." value={s.r} onChange={(v) => set("r", v)} max={25} />
        <NumberField label="Months remaining" help="How many months are left until the current term ends, not the full amortization." value={s.m} onChange={(v) => set("m", Math.round(v))} max={120} suffix=" months" />
        <Segmented label="Mortgage type" help="Variable mortgages usually use three months’ interest. Fixed mortgages use the larger of that and the IRD." value={s.t} onChange={(v) => set("t", v)} options={[{value:"fixed",label:"Fixed"},{value:"variable",label:"Variable"}]} />
      </FieldGroup>
      {fixed && <FieldGroup title="Lender comparison rate">
        <Segmented label="Lender method" help="A big bank may compare posted rates after your original discount. A monoline (mortgage-only lender) generally compares against a rate for the time left." value={s.l} onChange={(v) => set("l", v)} options={[{value:"bank",label:"Big bank"},{value:"monoline",label:"Monoline"}]} />
        {s.l === "bank" ? <>
          <PercentInput label="Original posted rate" help="The lender’s advertised rate for your original term when you signed, before your negotiated discount." value={s.op} onChange={(v) => set("op", v)} max={25} helper={`Original discount: ${rate2((s.op-s.r)/100)}`} />
          <PercentInput label="Today’s posted rate" help="The lender’s advertised rate for the closest term to your months remaining. We subtract your original discount." value={s.cp} onChange={(v) => set("cp", v)} max={25} helper={`Suggested posted term: ${yearsText(term)}.`} />
        </> : <PercentInput label="Comparison rate" help="Today’s lender rate for the remaining term; ask your lender which comparison rate it uses." value={s.c} onChange={(v) => set("c", v)} max={25} />}
      </FieldGroup>}
      <FieldGroup title="Switching costs and savings">
        <PercentInput label="New mortgage rate" help="The rate you would actually receive if you switched today." value={s.nr} onChange={(v) => set("nr", v)} max={25} />
        <CurrencyInput label="Other switch costs" help="Enter any appraisal, legal, discharge or other fees you would pay, excluding the penalty." value={s.sc} onChange={(v) => set("sc", v)} max={1_000_000} cents />
        <NumberField label="Remaining amortization" help="Years left to pay off the loan. We use the same remaining amortization and monthly payments to compare falling balances." value={s.y} onChange={(v) => set("y", v)} min={1} max={35} suffix=" years" />
      </FieldGroup>
    </>}
    results={<>
      <ResultCard heading="Estimated break penalty" sentence={sentence} hero>
        <div className="m-hero-figure"><strong>{cents(estimate.penalty)}</strong><span>{months ? method : "at maturity"}</span></div>
        <StatGrid items={[
          { label: "Three months’ interest", value: cents(estimate.threeMonths) },
          { label: "Interest rate differential", value: fixed ? cents(estimate.ird) : "Not used", ...(fixed ? { sub: `${rate2(estimate.comparison)} comparison rate` } : {}) },
        ]} />
      </ResultCard>
      {months > 0 && <>
        <ResultCard heading="Is it worth switching?" sentence={switchSentence} tone={estimate.netSavings >= 0 ? "good" : "warn"}>
          <StatGrid items={[{label:"Interest saved before renewal",value:cents(estimate.savings)},{label:"Penalty and switch costs",value:cents(estimate.penalty+s.sc)},{label:"Net savings after costs",value:cents(estimate.netSavings),strong:true}]} />
        </ResultCard>
        <MoneyChart title="Interest saved over time" data={estimate.savingsByMonth} xKey="month" xLabel="Month" unitLabel="Cumulative · CAD" series={[
          {key:"savings",label:"Interest saved",type:"line",color:"#1d4ed8"},{key:"cost",label:"Upfront costs",type:"line",color:"#9a3412",dash:"5 4"},
        ]} />
      </>}
      <Tip title="Selling instead of switching?"><p>Ask your lender for a written payout quote. Lender rules can differ from this estimate.</p><Link className="tools-inline-link" href={salePenaltyHref}>Open Sale Proceeds to use this estimate →</Link></Tip>
    </>}
    summary={{ calculator:"penalty",balance:s.b,contractRate:s.r/100,monthsRemaining:months,type:s.t,lender:s.l,penalty:estimate.penalty,method:estimate.method,breakEvenMonth:estimate.breakEvenMonth }}
    pdf={{ title:"Mortgage Penalty Calculator", summary:[sentence,`Balance: ${cents(s.b)} at ${rate2(s.r/100)} (${s.t}); ${monthsText(months)} remaining; ${yearsText(s.y)} remaining amortization.`, `Three months’ interest: ${cents(estimate.threeMonths)}.${fixed ? ` IRD: ${cents(estimate.ird)} using the ${s.l === "bank" ? "posted-rate" : "monoline"} comparison of ${rate2(estimate.comparison)}.` : ""}`, ...(months ? [switchSentence,`Other switch costs: ${cents(s.sc)}. Net interest savings after costs: ${cents(estimate.netSavings)}.`] : [])], notes:[] }} />;
}
