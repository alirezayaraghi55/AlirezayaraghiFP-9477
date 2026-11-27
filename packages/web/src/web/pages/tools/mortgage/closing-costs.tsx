import { MortgageShell, ResultCard, StatGrid, Tip } from "../../../components/tools/mortgage/frame";
import { CurrencyInput, FieldGroup, OptionalCurrencyInput, Segmented, YesNo } from "../../../components/tools/mortgage/fields";
import { cents, yearsText } from "../../../components/tools/mortgage/format";
import { booleanCodec, enumCodec, numberCodec, optionalNumberCodec, useUrlState, type Codecs } from "../../../hooks/useUrlState";
import { closingCosts, type ClosingLocation } from "../../../lib/finance/mortgage-closing";
import { mortgageInsurance, type Province } from "../../../lib/finance/mortgage-insurance";
import { MORTGAGE_RULES as R } from "../../../lib/finance/mortgage-rules";

type State = { p: number; d: number; l: ClosingLocation; pr: Province; lt: number; ft: boolean; nb: boolean; y: "25" | "30"; le: number; ti: number; in: number; ap: number; mv: number; ad: number | null; bu: number };
const DEFAULTS: State = { p: 600_000, d: 60_000, l: "toronto", pr: "other", lt: 0, ft: true, nb: false, y: "25", le: R.closingFees.legal, ti: R.closingFees.title, in: R.closingFees.inspection, ap: R.closingFees.appraisal, mv: R.closingFees.moving, ad: null, bu: 0 };
const fee = numberCodec(0, 2_000_000);
const CODECS: Codecs<State> = { p:numberCodec(1_000,50_000_000),d:numberCodec(0,50_000_000),l:enumCodec(["on","toronto","other"]),pr:enumCodec(["ON","QC","SK","other"]),lt:fee,ft:booleanCodec,nb:booleanCodec,y:enumCodec(["25","30"]),le:fee,ti:fee,in:fee,ap:fee,mv:fee,ad:optionalNumberCodec(0,2_000_000),bu:fee };
const locations = { toronto:"City of Toronto",on:"Ontario outside Toronto",other:"Another province or territory" };
const fees = [
  ["le","Legal fees","Your lawyer’s fees and disbursements for preparing and registering the purchase."],
  ["ti","Title insurance","A one-time premium that helps protect against certain title problems."],
  ["in","Home inspection","What you expect to pay for a professional inspection."],
  ["ap","Appraisal","The cost of valuing the property for your lender."],
  ["mv","Moving","Include movers, truck rental and packing if applicable."],
] as const;

export default function MortgageClosingCostsPage() {
  const { state:s, set, reset, shareUrl } = useUrlState(DEFAULTS,CODECS);
  const province = s.l === "other" ? s.pr : "ON";
  const assume = { price:s.p,firstTime:s.ft,newBuild:s.nb,province };
  const initial = mortgageInsurance({ ...assume, down:s.d, years:Number(s.y) });
  const years = initial.amortIneligible ? 25 : Number(s.y);
  const down = Math.min(s.p,Math.max(initial.minDown,s.d));
  const estimate = closingCosts({ ...assume, down, location:s.l, manualLtt:s.lt, years, legal:s.le, title:s.ti, inspection:s.in, appraisal:s.ap, moving:s.mv, adjustments:s.ad, builder:s.bu });
  const missingTax = s.l === "other" && s.lt === 0;
  const downError = initial.belowMinimum ? `Minimum down payment is ${cents(initial.minDown)}. The estimate uses that minimum.` : s.d > s.p ? "The down payment can’t exceed the price. The estimate uses the price." : undefined;
  const sentence = `Plan for ${cents(estimate.total)} ${missingTax ? "before any local land transfer tax" : "in cash on closing day, including your down payment"}.`;
  return <MortgageShell calc="closing-costs" onReset={reset} shareUrl={shareUrl}
    inputs={<>
      <FieldGroup title="Home purchase">
        <CurrencyInput label="Purchase price" help="Enter the price on your purchase agreement, before closing costs." value={s.p} onChange={(v)=>set("p",v)} min={1_000} max={50_000_000} />
        <CurrencyInput label="Down payment" help="Cash you put toward the price, separate from closing fees." value={s.d} onChange={(v)=>set("d",v)} max={50_000_000} error={downError} />
        <Segmented label="Property location" help="Ontario land transfer tax is calculated automatically. The City of Toronto also charges municipal land transfer tax." value={s.l} onChange={(v)=>set("l",v)} options={[{value:"on",label:"Ontario"},{value:"toronto",label:"Toronto"},{value:"other",label:"Other"}]} helper={locations[s.l]} />
        {s.l === "other" && <>
          <Segmented label="Province for premium tax" help="Quebec and Saskatchewan charge sales tax on mortgage insurance premiums. Use Other for provinces or territories not listed." value={s.pr} onChange={(v)=>set("pr",v)} options={[{value:"QC",label:"Quebec"},{value:"SK",label:"Saskatchewan"},{value:"other",label:"Other"}]} columns={2} />
          <CurrencyInput label="Local land transfer tax" help="Enter the applicable transfer tax or registration fee after any local rebates. It is not calculated outside Ontario." value={s.lt} onChange={(v)=>set("lt",v)} max={2_000_000} cents />
        </>}
        <YesNo label="First-time home buyer" help="Estimates the maximum Ontario and Toronto first-time buyer rebates where applicable. Confirm your eligibility with your lawyer; this also affects 30-year insured eligibility." value={s.ft} onChange={(v)=>set("ft",v)} />
        <YesNo label="New build" help="A newly built home may qualify for insured 30-year amortization and can have extra builder fees." value={s.nb} onChange={(v)=>set("nb",v)} />
        <Segmented label="Amortization" help="Used for the insurance premium, which can affect sales tax. A 30-year insured mortgage requires a first-time buyer or a newly built home." value={s.y} onChange={(v)=>set("y",v)} options={[{value:"25",label:"25 years"},{value:"30",label:"30 years"}]} helper={initial.amortIneligible ? "This insured loan uses 25 years because neither eligibility condition is met." : undefined} />
      </FieldGroup>
      <FieldGroup title="Editable closing fees">
        {fees.map(([key,label,help])=><CurrencyInput key={key} label={label} help={help} value={s[key]} onChange={(v)=>set(key,v)} max={2_000_000} cents />)}
        <OptionalCurrencyInput label="Property tax and utility adjustments" help="Leave blank to estimate one month of property tax at 1% of the purchase price per year. Replace it with your actual adjustment when known." value={s.ad} onChange={(v)=>set("ad",v)} max={2_000_000} cents placeholder={`Auto: ${cents(estimate.adjustments)}`} />
        {s.nb && <CurrencyInput label="Builder adjustments" help="Enter any builder charges such as Tarion enrolment, utility hookups or levies. Ask your builder for an itemized estimate." value={s.bu} onChange={(v)=>set("bu",v)} max={2_000_000} cents />}
      </FieldGroup>
    </>}
    results={<>
      <ResultCard heading="Cash needed on closing day" sentence={sentence} hero>
        <div className="m-hero-figure"><strong>{cents(estimate.total)}</strong><span>{missingTax ? "excluding unentered local tax" : "estimated closing cash"}</span></div>
        <StatGrid items={[{label:"Down payment",value:cents(down)},{label:"Closing costs",value:cents(estimate.closingCosts)},{label:"Land transfer tax after rebates",value:cents(estimate.landTransferNet)}]} />
      </ResultCard>
      <ResultCard heading="Closing cost breakdown" sentence="Transfer taxes are shown after rebates. Sales tax on mortgage insurance is paid in cash; the insurance premium itself is not included in the cash total.">
        <div className="m-lines-wrap"><table className="m-lines">
          <caption>Estimated amounts in Canadian dollars</caption>
          <thead><tr><th scope="col">Item</th><th scope="col">Cash due</th></tr></thead>
          <tbody>{estimate.lines.map((row)=><tr key={row.key}><th scope="row">{row.label}{row.before !== undefined && <small className="m-line-note">Before rebate: {cents(row.before)} · rebate: {cents(row.rebate ?? 0)}</small>}</th><td>{cents(row.amount)}</td></tr>)}
          <tr className="m-subtotal"><th scope="row">Closing costs</th><td>{cents(estimate.closingCosts)}</td></tr><tr><th scope="row">Down payment</th><td>{cents(down)}</td></tr></tbody>
          <tfoot><tr><th scope="row">Total cash</th><td>{cents(estimate.total)}</td></tr></tfoot>
        </table></div>
      </ResultCard>
      {s.nb && <Tip title="Check what your builder’s price includes"><p>Builder adjustments and new-home HST rebates vary. Rebates are not calculated here; ask your builder and lawyer what applies to your purchase.</p></Tip>}
    </>}
    summary={{ calculator:"closing-costs",price:s.p,down,location:s.l,firstTime:s.ft,landTransferTax:estimate.landTransferNet,total:estimate.total }}
    pdf={{ title:"Closing Costs Calculator", summary:[sentence,`${locations[s.l]} · purchase price ${cents(s.p)} · down payment ${cents(down)} · amortization ${yearsText(years)} · first-time buyer ${s.ft ? "yes" : "no"} · new build ${s.nb ? "yes" : "no"}.`, ...estimate.lines.map((row)=>`${row.label}: ${cents(row.amount)}${row.before === undefined ? "" : ` (before rebate ${cents(row.before)}, rebate ${cents(row.rebate ?? 0)})`}.`),`Closing costs before down payment: ${cents(estimate.closingCosts)}.`, ...(downError ? [downError] : [])], notes:[] }} />;
}
