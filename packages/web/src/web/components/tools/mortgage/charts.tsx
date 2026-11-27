import { useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ChartNoAxesCombined, Table2 } from "lucide-react";
import { money, percent } from "../controls";
import type { YearRow } from "../../../lib/finance/mortgage-math";
import type { WaterfallStep } from "../../../lib/finance/mortgage-sale";

const GOOD = "#1e7a4c";
const WARN = "#a15c07";
const BAD = "#b42318";

/** Half-circle gauge for a debt-service ratio against its limit. */
export function Gauge({ label, short, value, limit, help }: { label: string; short: string; value: number; limit: number; help: string }) {
  const scale = Math.max(limit * 1.5, value * 1.05, 0.01);
  const share = Math.min(1, Math.max(0, value / scale));
  const limitShare = limit / scale;
  const point = (t: number, r: number) => {
    const angle = Math.PI * (1 - t);
    return [60 + r * Math.cos(angle), 62 - r * Math.sin(angle)];
  };
  const arc = (from: number, to: number, r: number) => {
    const [x1, y1] = point(from, r);
    const [x2, y2] = point(to, r);
    return `M ${x1} ${y1} A ${r} ${r} 0 ${to - from > 0.5 ? 1 : 0} 1 ${x2} ${y2}`;
  };
  const within = value <= limit + 1e-9;
  const colour = within ? (value > limit * 0.9 ? WARN : GOOD) : BAD;
  const [lx1, ly1] = point(limitShare, 40);
  const [lx2, ly2] = point(limitShare, 58);
  const verdict = within ? "within the limit" : "over the limit";
  return (
    <figure className="m-gauge" aria-label={`${label}: ${percent(value)}, limit ${percent(limit)}, ${verdict}.`} title={help}>
      <svg viewBox="0 0 120 72" aria-hidden="true">
        <path d={arc(0, 1, 49)} stroke="#e3ecf7" strokeWidth="12" fill="none" strokeLinecap="round" />
        {share > 0 && <path d={arc(0, Math.max(share, 0.005), 49)} stroke={colour} strokeWidth="12" fill="none" strokeLinecap="round" />}
        <line x1={lx1} y1={ly1} x2={lx2} y2={ly2} stroke="#0b2545" strokeWidth="2.5" />
      </svg>
      <figcaption>
        <strong style={{ color: colour }}>{percent(value)}</strong>
        <span>
          {short} · limit {percent(limit)}
        </span>
        <small>{within ? "Within the limit" : "Over the limit"}</small>
      </figcaption>
    </figure>
  );
}

/** Housing cost as a share of gross income, on a Comfortable / Stretch / Maximum bar. */
export function ComfortMeter({
  share,
  comfort,
  max,
  zone,
}: {
  share: number;
  comfort: number;
  max: number;
  zone: "comfortable" | "stretch" | "maximum";
}) {
  const scale = Math.max(max * 1.25, share * 1.05);
  const pos = (v: number) => `${Math.min(100, Math.max(0, (v / scale) * 100))}%`;
  const names = { comfortable: "Comfortable", stretch: "Stretch", maximum: "Maximum" };
  return (
    <div
      className="m-comfort"
      role="group"
      aria-label={`Comfort meter: housing costs are ${percent(share)} of gross income — ${names[zone]}. Comfortable is up to ${percent(comfort)}.`}
    >
      <div className="m-comfort-bar" aria-hidden="true">
        <span className="comfortable" style={{ width: pos(comfort) }} />
        <span className="stretch" style={{ left: pos(comfort), width: `calc(${pos(max)} - ${pos(comfort)})` }} />
        <span className="maximum" style={{ left: pos(max), right: 0 }} />
        <i className="m-comfort-marker" style={{ left: pos(share) }} />
      </div>
      <div className="m-comfort-labels" aria-hidden="true">
        <span className={zone === "comfortable" ? "on" : ""}>Comfortable ≤ {percent(comfort)}</span>
        <span className={zone === "stretch" ? "on" : ""}>Stretch</span>
        <span className={zone === "maximum" ? "on" : ""}>Maximum</span>
      </div>
    </div>
  );
}

function ViewToggle({ table, onToggle }: { table: boolean; onToggle: () => void }) {
  return (
    <button type="button" className="table-toggle m-view-toggle" onClick={onToggle} aria-expanded={table} data-pdf-skip>
      {table ? <ChartNoAxesCombined size={16} aria-hidden="true" /> : <Table2 size={16} aria-hidden="true" />}
      {table ? "View as chart" : "View as table"}
    </button>
  );
}

const WATERFALL_COLOURS = { start: "#0b2545", cost: "#94a3b8", end: "#2563eb" };

/** Sale price → each cost → cash in hand. Costs float from the running total. */
export function Waterfall({ title, steps }: { title: string; steps: WaterfallStep[] }) {
  const [table, setTable] = useState(false);
  const shown = steps.filter((s) => s.kind !== "cost" || s.amount > 0);
  const data = shown.map((s) => ({ ...s, display: s.kind === "cost" ? -s.amount : s.amount }));
  const axis = (v: number) => (Math.abs(v) >= 1e6 ? `$${(v / 1e6).toFixed(1)}m` : `$${Math.round(v / 1000)}k`);
  return (
    <div className="tool-card chart-card m-waterfall" data-pdf>
      <div className="chart-heading">
        <h3>{title}</h3>
        <span className="helper">CAD · hover a bar for the amount</span>
      </div>
      <div className="chart-legend">
        <span>
          <i style={{ background: WATERFALL_COLOURS.start }} />
          Sale price
        </span>
        <span>
          <i style={{ background: WATERFALL_COLOURS.cost }} />
          Costs
        </span>
        <span>
          <i style={{ background: WATERFALL_COLOURS.end }} />
          Cash in hand
        </span>
      </div>
      {table ? (
        <div className="chart-table-wrap">
          <table>
            <caption>{title} — CAD</caption>
            <thead>
              <tr>
                <th scope="col">Step</th>
                <th scope="col">Amount</th>
              </tr>
            </thead>
            <tbody>
              {data.map((s) => (
                <tr key={s.key}>
                  <th scope="row">{s.label}</th>
                  <td>{s.kind === "cost" ? `− ${money(s.amount)}` : money(s.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <section className="responsive-chart" style={{ height: 44 * data.length + 40 }} aria-label={`${title}, chart`}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} layout="vertical" margin={{ top: 4, right: 72, bottom: 4, left: 4 }} accessibilityLayer>
              <CartesianGrid stroke="#EEF4FB" horizontal={false} />
              <XAxis type="number" tickFormatter={axis} tick={{ fontSize: 13, fill: "#5B6B82" }} axisLine={false} tickLine={false} />
              <YAxis
                type="category"
                dataKey="label"
                width={128}
                tick={{ fontSize: 13, fill: "#13315c" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: "rgba(46,111,216,0.06)" }}
                content={({ active, payload }) => {
                  const row = active ? (payload?.[0]?.payload as (typeof data)[number] | undefined) : undefined;
                  if (!row) return null;
                  return (
                    <div className="tools-chart-tooltip">
                      <strong>{row.label}</strong>
                      <p>
                        <span>{row.kind === "cost" ? "Cost" : row.kind === "end" ? "You keep" : "Price"}</span>
                        {row.kind === "cost" ? `− ${money(row.amount)}` : money(row.amount)}
                      </p>
                    </div>
                  );
                }}
              />
              <Bar dataKey="base" stackId="w" fill="transparent" isAnimationActive={false} />
              <Bar dataKey="value" stackId="w" radius={[0, 6, 6, 0]} isAnimationActive={false}>
                {data.map((s) => (
                  <Cell key={s.key} fill={WATERFALL_COLOURS[s.kind]} />
                ))}
                <LabelList
                  dataKey="display"
                  position="right"
                  formatter={(v: unknown) => {
                    const n = Number(v);
                    return n < 0 ? `−${axis(-n)}` : axis(n);
                  }}
                  style={{ fontSize: 13, fill: "#13315c" }}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </section>
      )}
      <ViewToggle table={table} onToggle={() => setTable((t) => !t)} />
    </div>
  );
}

/** Year-by-year amortization table: first years, then "Show all years". */
export function AmortTable({ rows, prepaid }: { rows: YearRow[]; prepaid: boolean }) {
  const [all, setAll] = useState(false);
  const first = 5;
  const shown = all ? rows : rows.slice(0, first);
  return (
    <div className="tool-card m-amort" data-pdf>
      <div className="chart-heading">
        <h3>Year-by-year schedule</h3>
        <span className="helper">CAD · totals for each year</span>
      </div>
      <div className="chart-table-wrap m-amort-table">
        <table>
          <caption>Amortization schedule by year — CAD</caption>
          <thead>
            <tr>
              <th scope="col">Year</th>
              <th scope="col">Paid</th>
              <th scope="col">Interest</th>
              <th scope="col">Principal</th>
              {prepaid && <th scope="col">Extra</th>}
              <th scope="col">Balance</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r.year}>
                <th scope="row">{r.year}</th>
                <td>{money(r.paid)}</td>
                <td>{money(r.interest)}</td>
                <td>{money(r.principal)}</td>
                {prepaid && <td>{money(r.prepaid)}</td>}
                <td>{money(r.balance)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > first && (
        <button type="button" className="tool-button secondary m-show-all" onClick={() => setAll((a) => !a)} aria-expanded={all} data-pdf-skip>
          {all ? `Show first ${first} years` : `Show all ${rows.length} years`}
        </button>
      )}
    </div>
  );
}
