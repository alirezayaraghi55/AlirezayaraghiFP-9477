import { useId, useState } from "react";
import {
  ComposedChart,
  Bar,
  Line,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  ReferenceArea,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { Table2, ChartNoAxesCombined } from "lucide-react";
import { money } from "./controls";
import { COLORS } from "../../lib/constants";
export type Series = {
  key: string;
  label: string;
  color: string;
  type: "bar" | "line" | "area";
  stack?: string;
  dash?: string;
  striped?: boolean;
};
export type ChartPoint = { [key: string]: number | boolean | number[] | null | undefined };
export function MoneyChart({
  title,
  data,
  xKey = "year",
  series,
  band = false,
  references = [],
  shade,
  extraFrom,
  height = 290,
  syncId,
  unitLabel = "Future values · CAD",
  bandLabel = "Illustrative range",
  bandColumns = ["Lower scenario", "Upper scenario"],
  xLabel,
}: {
  title: string;
  data: ChartPoint[];
  xKey?: string;
  series: Series[];
  band?: boolean;
  references?: { x: number; label: string }[];
  shade?: { from: number; to: number; label: string };
  extraFrom?: number;
  height?: number;
  syncId?: string;
  unitLabel?: string;
  bandLabel?: string;
  bandColumns?: [string, string];
  /** Label for the x value in the tooltip and table; defaults to "Age" or "Year". */
  xLabel?: string;
}) {
  const [table, setTable] = useState(false);
  const xName = xLabel ?? (xKey === "age" ? "Age" : "Year");
  const pattern = useId().replaceAll(":", "");
  const formatAxis = (v: number) =>
    Math.abs(v) >= 1e6 ? `$${(v / 1e6).toFixed(1)}m` : `$${Math.round(v / 1000)}k`;
  return (
    <div className="tool-card chart-card" data-pdf>
      <div className="chart-heading">
        <h3>{title}</h3>
        <span className="helper">{unitLabel}</span>
      </div>
      <div className="chart-legend">
        {series.map((s) => (
          <span key={s.key}>
            <i style={{ background: s.color }} />
            {s.label}
          </span>
        ))}
        {band && (
          <span>
            <i style={{ background: COLORS.band }} />
            {bandLabel}
          </span>
        )}
      </div>
      <section className="responsive-chart" style={{ height }} aria-label={`${title}, chart`}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={data}
            syncId={syncId}
            syncMethod="value"
            margin={{ top: 24, right: 12, bottom: 5, left: 0 }}
            accessibilityLayer
          >
            <defs>
              <linearGradient id={`${pattern}-growth`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#3B82F6" />
                <stop offset="100%" stopColor="#38BDF8" />
              </linearGradient>
              <pattern id={pattern} width="6" height="6" patternUnits="userSpaceOnUse">
                <rect width="6" height="6" fill={COLORS.grant} />
                <path d="M0,6 L6,0" stroke="#ffffff" strokeWidth="1" />
              </pattern>
            </defs>
            <CartesianGrid stroke="#EEF4FB" vertical={false} />
            <XAxis
              dataKey={xKey}
              type="number"
              domain={["dataMin", "dataMax"]}
              allowDuplicatedCategory={false}
              tick={{ fontSize: 13, fill: "#5B6B82" }}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              tickFormatter={formatAxis}
              width={60}
              tick={{ fontSize: 13, fill: "#5B6B82" }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              cursor={{ fill: "#E0F2FE", fillOpacity: 0.5 }}
              content={({ active, payload, label }) => {
                if (!active || !payload?.length) return null;
                const row = payload[0].payload as ChartPoint;
                return (
                  <div className="tools-chart-tooltip">
                    <strong>
                      {xName} {label}
                    </strong>
                    {series.map((s) => (
                      <p key={s.key}>
                        <span className="tooltip-series">
                          <i style={{ background: s.color }} />
                          {s.label}
                        </span>
                        <span>{money(Number(row[s.key] ?? 0))}</span>
                      </p>
                    ))}
                    {"balance" in row && !series.some((s) => s.key === "balance") && (
                      <p>
                        Total<span>{money(Number(row.balance))}</span>
                      </p>
                    )}
                    {"todayDollars" in row && (
                      <p>
                        Today’s dollars<span>{money(Number(row.todayDollars))}</span>
                      </p>
                    )}
                    {band && Array.isArray(row.range) && (
                      <p>
                        {bandLabel}
                        <span>
                          {money(row.range[0])}–{money(row.range[1])}
                        </span>
                      </p>
                    )}
                  </div>
                );
              }}
            />
            {shade && (
              <ReferenceArea
                x1={shade.from}
                x2={shade.to}
                fill="#FDF2F2"
                fillOpacity={0.8}
                label={{
                  value: shade.label,
                  position: "insideTopRight",
                  fill: "#5B6B82",
                  fontSize: 13,
                }}
              />
            )}
            {extraFrom !== undefined && (
              <ReferenceArea
                x1={extraFrom}
                x2={Number(data.at(-1)?.[xKey])}
                fill="#E6F1FC"
                fillOpacity={0.4}
                label={{
                  value: "Beyond planned life expectancy",
                  position: "insideTopRight",
                  fontSize: 13,
                  fill: "#5B6B82",
                }}
              />
            )}
            {band && (
              <Area
                dataKey="range"
                fill={COLORS.band}
                fillOpacity={0.2}
                stroke="none"
                isAnimationActive={false}
                animationDuration={400}
              />
            )}
            {series.map((s) =>
              s.type === "bar" ? (
                <Bar
                  key={s.key}
                  dataKey={s.key}
                  name={s.label}
                  fill={
                    s.striped
                      ? `url(#${pattern})`
                      : s.key.toLowerCase().includes("growth")
                        ? `url(#${pattern}-growth)`
                        : s.color
                  }
                  stackId={s.stack}
                  radius={s.key.toLowerCase().includes("growth") ? [6, 6, 0, 0] : 0}
                  isAnimationActive={false}
                  animationDuration={400}
                />
              ) : s.type === "area" ? (
                <Area
                  key={s.key}
                  dataKey={s.key}
                  name={s.label}
                  stroke={s.color}
                  fill={COLORS.band}
                  fillOpacity={0.3}
                  strokeWidth={2}
                  isAnimationActive={false}
                  animationDuration={400}
                />
              ) : (
                <Line
                  key={s.key}
                  dataKey={s.key}
                  name={s.label}
                  stroke={s.color}
                  strokeWidth={2}
                  strokeDasharray={s.dash}
                  dot={false}
                  isAnimationActive={false}
                  animationDuration={400}
                />
              ),
            )}
            {references.map((ref) => (
              <ReferenceLine
                key={ref.label}
                x={ref.x}
                stroke={COLORS.invested}
                strokeDasharray="4 4"
                label={{
                  value: ref.label,
                  position: "insideTopLeft",
                  fontSize: 13,
                  fill: "#0B2545",
                }}
              />
            ))}
          </ComposedChart>
        </ResponsiveContainer>
      </section>
      <button
        type="button"
        className="table-toggle"
        aria-expanded={table}
        onClick={() => setTable(!table)}
      >
        {table ? <ChartNoAxesCombined size={15} /> : <Table2 size={15} />}{" "}
        {table ? "Hide table" : "View as table"}
      </button>
      {table && (
        <div className="chart-table-wrap">
          <table>
            <caption>
              {title} — {unitLabel}
            </caption>
            <thead>
              <tr>
                <th>{xName}</th>
                {series.map((s) => (
                  <th key={s.key}>{s.label}</th>
                ))}
                {data.some((row) => "todayDollars" in row) && <th>Today’s dollars</th>}
                {band && (
                  <>
                    <th>{bandColumns[0]}</th>
                    <th>{bandColumns[1]}</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody>
              {data.map((row, index) => (
                <tr key={`${row[xKey]}-${index}`}>
                  <th scope="row">{String(row[xKey])}</th>
                  {series.map((s) => (
                    <td key={s.key}>{money(Number(row[s.key] ?? 0))}</td>
                  ))}
                  {"todayDollars" in row && <td>{money(Number(row.todayDollars ?? 0))}</td>}
                  {band && (
                    <>
                      <td>{money(Array.isArray(row.range) ? row.range[0] : 0)}</td>
                      <td>{money(Array.isArray(row.range) ? row.range[1] : 0)}</td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
export function DonutCard({
  title,
  items,
  total,
  centreLabel = "Total value",
}: {
  title: string;
  items: { label: string; value: number; color: string }[];
  total: number;
  /** Text under the total in the middle of the donut. */
  centreLabel?: string;
}) {
  const positive = items.filter((i) => i.value > 0);
  const gradient = useId().replaceAll(":", "");
  const data = positive.length ? positive : [{ label: "No value", value: 1, color: "#E6F1FC" }];
  return (
    <div className="tool-card donut-card" data-pdf>
      <h3>{title}</h3>
      <div className="donut-layout">
        <div className="donut-chart">
          <ResponsiveContainer width="100%" height={195}>
            <PieChart>
              <defs>
                <linearGradient id={`${gradient}-donut`} x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#3B82F6" />
                  <stop offset="100%" stopColor="#38BDF8" />
                </linearGradient>
              </defs>
              <Pie
                data={data}
                dataKey="value"
                nameKey="label"
                innerRadius={64}
                outerRadius={86}
                cornerRadius={6}
                paddingAngle={positive.length > 1 ? 2 : 0}
                isAnimationActive={false}
                animationDuration={400}
              >
                {data.map((i) => (
                  <Cell
                    fill={i.color === COLORS.growth ? `url(#${gradient}-donut)` : i.color}
                    key={i.label}
                  />
                ))}
              </Pie>
              <Tooltip formatter={(v) => money(Number(v))} />
            </PieChart>
          </ResponsiveContainer>
          <div className="donut-centre">
            <strong>{money(total)}</strong>
            <small>{centreLabel}</small>
          </div>
        </div>
        <div className="donut-stats">
          {items.map((i) => (
            <div key={i.label}>
              <span>
                <i style={{ background: i.color }} />
                {i.label}
              </span>
              <strong>{total > 0 ? ((i.value / total) * 100).toFixed(1) : "0.0"}%</strong>
              <small>{money(i.value)}</small>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
