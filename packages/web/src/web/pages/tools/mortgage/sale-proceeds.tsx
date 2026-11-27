import { Link } from "wouter";
import { MortgageShell, ResultCard, ScenarioTiles, StatGrid, Tip } from "../../../components/tools/mortgage/frame";
import { CurrencyInput, FieldGroup, PercentInput } from "../../../components/tools/mortgage/fields";
import { Waterfall } from "../../../components/tools/mortgage/charts";
import { cents, rate2 } from "../../../components/tools/mortgage/format";
import { numberCodec, useUrlState, type Codecs } from "../../../hooks/useUrlState";
import { saleProceeds } from "../../../lib/finance/mortgage-sale";
import { MORTGAGE_RULES as R } from "../../../lib/finance/mortgage-rules";
import { readPenalty } from "../../../lib/mortgage-penalty-transfer";

const DEFAULTS = { p:1_000_000, b:500_000, pe:0, c:R.sale.commission*100, l:R.sale.legal, s:R.sale.staging, m:R.sale.moving };
const large = numberCodec(0,50_000_000);
const fee = numberCodec(0,2_000_000);
const CODECS: Codecs<typeof DEFAULTS> = { p:numberCodec(1_000,50_000_000),b:large,pe:large,c:numberCodec(0,20),l:fee,s:fee,m:fee };
const costs = [
  ["l","Legal fees","What your lawyer charges to close the sale and discharge the mortgage."],
  ["s","Staging and repairs","Any preparation, staging, cleaning or repairs you expect to pay for."],
  ["m","Moving","Include movers, packing or storage if applicable."],
] as const;

export default function MortgageSaleProceedsPage() {
  const { state:s, set, reset, shareUrl } = useUrlState(DEFAULTS,CODECS);
  const previous = readPenalty();
  const inputs = { price:s.p,balance:s.b,penalty:s.pe,commission:s.c/100,legal:s.l,staging:s.s,moving:s.m };
  const result = saleProceeds(inputs);
  const shortfall = result.net < 0;
  const sentence = shortfall ? `You may need to bring ${cents(-result.net)} to closing because your payout and fees exceed the sale price.` : `You could keep ${cents(result.net)} after paying off the mortgage and covering selling costs.`;
  const scenarios = [
    { kind:"tough",shift:R.scenarios.salePrice.tough,label:"Sale price 5% lower" },
    { kind:"typical",shift:0,label:"Your estimated price" },
    { kind:"better",shift:R.scenarios.salePrice.better,label:"Sale price 5% higher" },
  ] as const;
  const tiles = scenarios.map(({ kind,shift,label }) => {
    const price = Math.round(s.p*(1+shift)*100)/100;
    const { net } = saleProceeds({ ...inputs,price });
    return { kind,label,value:cents(net),sub:`at ${cents(price)} sale price` };
  });
  return <MortgageShell calc="sale-proceeds" onReset={reset} shareUrl={shareUrl}
    inputs={<>
      <FieldGroup title="Sale and mortgage payout">
        <CurrencyInput label="Sale price" help="The amount you expect to receive for the home before selling expenses." value={s.p} onChange={(v)=>set("p",v)} min={1_000} max={50_000_000} />
        <CurrencyInput label="Mortgage balance" help="The principal you expect to owe as of closing; ask your lender for the actual payout statement." value={s.b} onChange={(v)=>set("b",v)} max={50_000_000} />
        <CurrencyInput label="Mortgage penalty" help="The fee to end your mortgage before the term ends. Leave at zero if no penalty applies." value={s.pe} onChange={(v)=>set("pe",v)} max={50_000_000} cents />
        <div className="m-transfer-actions">
          <Link className="tools-inline-link" href="/tools/mortgage/penalty">Estimate it with the penalty calculator →</Link>
          {previous !== null && <button type="button" className="tool-button secondary" onClick={()=>set("pe",previous)}>Use {cents(previous)} from the penalty calculator</button>}
        </div>
      </FieldGroup>
      <FieldGroup title="Selling costs">
        <PercentInput label="Real estate commission" help="Enter the total negotiated rate before HST. This Ontario model adds 13% HST on the commission, not the sale price." value={s.c} onChange={(v)=>set("c",v)} max={20} helper={`HST on commission: ${rate2(R.sale.hst)}`} />
        {costs.map(([key,label,help])=><CurrencyInput key={key} label={label} help={help} value={s[key]} onChange={(v)=>set(key,v)} max={2_000_000} cents />)}
      </FieldGroup>
    </>}
    results={<>
      <ResultCard heading={shortfall ? "Estimated shortfall" : "Estimated net proceeds"} sentence={sentence} hero>
        <div className="m-hero-figure"><strong>{cents(Math.abs(result.net))}</strong><span>{shortfall ? "cash needed" : "cash in hand"}</span></div>
        <StatGrid items={[{label:"Mortgage payout",value:cents(s.b+s.pe),sub:"including any penalty"},{label:"Commission and HST",value:cents(result.commission+result.hst),sub:`${cents(result.hst)} HST`},{label:"Total deductions",value:cents(result.costs)}]} />
      </ResultCard>
      <Waterfall title="From sale price to cash in hand" steps={result.steps} />
      <ScenarioTiles heading="What if the sale price changes?" sentence="Only the sale price and its percentage-based commission and HST change in these scenarios." tiles={tiles} upIsGood />
      <Tip title="Get a written payout statement"><p>Confirm your balance, penalty and any discharge fees. If you’re buying again, ask whether you can transfer your mortgage to the new home.</p></Tip>
    </>}
    summary={{ calculator:"sale-proceeds",price:s.p,balance:s.b,commission:inputs.commission,net:result.net }}
    pdf={{ title:"Home Sale Proceeds Calculator", summary:[sentence,`Sale price: ${cents(s.p)}; commission: ${rate2(inputs.commission)} plus ${rate2(R.sale.hst)} Ontario HST.`, ...result.steps.filter((step)=>step.kind==="cost").map((step)=>`${step.label}: ${cents(step.amount)}.`),`Net proceeds: ${cents(result.net)}.`, ...tiles.map((tile)=>`${tile.label}: ${tile.value} ${tile.sub}.`)], notes:[] }} />;
}
