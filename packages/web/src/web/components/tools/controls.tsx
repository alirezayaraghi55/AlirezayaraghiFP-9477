// Radix Viewport must remain its scroll primitive; a focusable viewport needs
// group semantics so the parent listbox still owns its options.
/* oxlint-disable jsx-a11y/prefer-tag-over-role */
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import * as Popover from "@radix-ui/react-popover";
import * as Slider from "@radix-ui/react-slider";
import * as Select from "@radix-ui/react-select";
import * as Checkbox from "@radix-ui/react-checkbox";
import {
  Check,
  ChevronDown,
  HelpCircle,
  TrendingUp,
  ShieldCheck,
  Wallet,
  Sparkles,
  CalendarDays,
  Lightbulb,
} from "lucide-react";
import { animate, useReducedMotion } from "framer-motion";
import { portfolios, PORTFOLIO_HELP, type Mix } from "../../lib/portfolios";
import { useInflation } from "../../hooks/useInflation";
import { BEFORE_LABEL } from "../../lib/constants";
import { useSelectAccessibility } from "./select-accessibility";
export const money = (v: number, cents = false) =>
  new Intl.NumberFormat("en-CA", {
    style: "currency",
    currency: "CAD",
    minimumFractionDigits: cents ? 2 : 0,
    maximumFractionDigits: cents ? 2 : 0,
  }).format(v);
export const percent = (v: number) => `${(v * 100).toFixed(1)}%`;
export function InfoPopover({
  text,
  label = "More information",
}: {
  text: string;
  label?: string;
}) {
  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <button type="button" className="info-trigger" aria-label={label}>
          <HelpCircle size={16} />
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content className="tools-popover" sideOffset={8} collisionPadding={16}>
          <p>{text}</p>
          <Popover.Arrow fill="white" />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
export type SliderProps = {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step?: number;
  prefix?: string;
  suffix?: string;
  help?: string;
  helper?: string;
  slider?: boolean;
};
export function SliderInput({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  prefix = "",
  suffix = "",
  help,
  helper,
  slider = true,
}: SliderProps) {
  const id = useId();
  const [draft, setDraft] = useState(String(Number(value.toFixed(2))));
  const [hint, setHint] = useState("");
  const editing = useRef(false);
  useEffect(() => {
    if (!editing.current) setDraft(String(Number(value.toFixed(2))));
  }, [value]);
  const commit = () => {
    editing.current = false;
    const parsed = Number(draft);
    const clamped = Number.isFinite(parsed) ? Math.max(min, Math.min(max, parsed)) : min;
    const next = slider ? clamped : Number((Math.round(clamped / step) * step).toFixed(4));
    setHint(
      next !== parsed
        ? `Kept within ${prefix}${min.toLocaleString("en-CA")}–${prefix}${max.toLocaleString("en-CA")}${suffix}.`
        : "",
    );
    setDraft(String(next));
    onChange(next);
  };
  return (
    <div className="slider-input">
      <div className="control-title">
        <label htmlFor={id}>{label}</label>
        {help && <InfoPopover text={help} label={`About ${label}`} />}
      </div>
      <div className="number-input">
        <span>{prefix}</span>
        <input
          id={id}
          aria-label={label}
          type="number"
          min={min}
          max={max}
          step={slider ? "any" : step}
          value={draft}
          onFocus={() => {
            editing.current = true;
          }}
          onChange={(e) => {
            setDraft(e.target.value);
            const number = Number(e.target.value);
            if (e.target.value !== "" && number >= min && number <= max)
              onChange(slider ? number : Number((Math.round(number / step) * step).toFixed(4)));
          }}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") commit();
          }}
        />
        <span>{suffix}</span>
      </div>
      {slider && (
        <>
          <Slider.Root
            className="tools-slider"
            value={[value]}
            min={min}
            max={max}
            step={step}
            onValueChange={(v) => {
              onChange(v[0]);
              setHint("");
            }}
            aria-label={`${label} slider`}
          >
            <Slider.Track className="slider-track">
              <Slider.Range className="slider-range" />
            </Slider.Track>
            <Slider.Thumb className="slider-thumb" aria-label={`${label} slider`} />
          </Slider.Root>
          <div className="slider-limits">
            <span>
              {prefix}
              {min.toLocaleString("en-CA")}
              {suffix}
            </span>
            <span>
              {prefix}
              {max.toLocaleString("en-CA")}
              {suffix}
            </span>
          </div>
        </>
      )}
      {helper && <p className="helper">{helper}</p>}
      {hint && (
        <output className="helper" aria-live="polite">
          {hint}
        </output>
      )}
    </div>
  );
}
export function ChoiceSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string; risk?: string }[];
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  useSelectAccessibility(open);
  return (
    <div className="select-field">
      <label id={id}>{label}</label>
      <Select.Root value={value} onValueChange={onChange} onOpenChange={setOpen}>
        <Select.Trigger className="tools-select" aria-labelledby={id}>
          <Select.Value />
          <Select.Icon>
            <ChevronDown size={16} />
          </Select.Icon>
        </Select.Trigger>
        <Select.Portal>
          <Select.Content
            className="tools-select-content"
            position="popper"
            sideOffset={5}
            collisionPadding={12}
          >
            <Select.Viewport tabIndex={0} role="group" aria-label={`${label} options`}>
              {options.map((o) => (
                <Select.Item key={o.value} value={o.value} className="tools-select-option">
                  <Select.ItemText>{o.label}</Select.ItemText>
                  {o.risk && <span className="risk-pill">{o.risk} risk</span>}
                  <Select.ItemIndicator>
                    <Check size={15} />
                  </Select.ItemIndicator>
                </Select.Item>
              ))}
            </Select.Viewport>
          </Select.Content>
        </Select.Portal>
      </Select.Root>
    </div>
  );
}
export function Toggle({
  label,
  checked,
  onChange,
  help,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  help?: string;
}) {
  const id = useId();
  return (
    <div className="toggle-row">
      <Checkbox.Root
        id={id}
        className="tools-checkbox"
        checked={checked}
        onCheckedChange={(v) => onChange(v === true)}
        aria-label={label}
      >
        <Checkbox.Indicator>
          <Check size={13} />
        </Checkbox.Indicator>
      </Checkbox.Root>
      <label htmlFor={id}>{label}</label>
      {help && <InfoPopover text={help} label={`About ${label}`} />}
    </div>
  );
}
export function RiskSelector({
  label,
  mix,
  onChange,
  band,
  onBandChange,
  riskNote,
}: {
  label?: string;
  mix: Mix;
  onChange: (v: Mix) => void;
  band?: boolean;
  onBandChange?: (v: boolean) => void;
  /** Replaces the default risk sentence, e.g. with severe-year wording. */
  riskNote?: string;
}) {
  const selected = portfolios.find((p) => p.id === mix.id);
  const id = useId();
  const [open, setOpen] = useState(false);
  useSelectAccessibility(open);
  return (
    <div className="risk-selector">
      {label && <p className="investment-context">{label}</p>}
      <div className="select-field investment-select">
        <div className="control-title">
          <label id={id} htmlFor={`${id}-select`}>
            Choose your investment type
          </label>
          <InfoPopover text={PORTFOLIO_HELP} label="About investment types" />
        </div>
        <Select.Root
          value={mix.id}
          onOpenChange={setOpen}
          onValueChange={(value) => {
            const portfolio = portfolios.find((p) => p.id === value);
            onChange(
              portfolio
                ? { id: portfolio.id, rate: portfolio.rate }
                : { id: "custom", rate: mix.rate },
            );
          }}
        >
          <Select.Trigger id={`${id}-select`} className="tools-select" aria-labelledby={id}>
            <Select.Value>
              {selected ? (
                <span className="investment-trigger-copy">
                  <span>{selected.name}</span>
                  <span
                    className={`risk-pill risk-${selected.risk.toLowerCase().replaceAll("–", "-").replaceAll(" ", "-")}`}
                  >
                    {selected.risk}
                  </span>
                  <small>{percent(selected.rate)} avg</small>
                </span>
              ) : (
                "Custom rate…"
              )}
            </Select.Value>
            <Select.Icon>
              <ChevronDown size={16} />
            </Select.Icon>
          </Select.Trigger>
          <Select.Portal>
            <Select.Content
              className="tools-select-content investment-options"
              position="popper"
              sideOffset={5}
              collisionPadding={12}
            >
              <Select.Viewport tabIndex={0} role="group" aria-label="Investment options">
                {portfolios.map((p) => (
                  <Select.Item
                    value={p.id}
                    key={p.id}
                    className="tools-select-option investment-option"
                    textValue={p.name}
                  >
                    <div className="investment-option-copy">
                      <div>
                        <Select.ItemText>{p.name}</Select.ItemText>
                        <span
                          className={`risk-pill risk-${p.risk.toLowerCase().replaceAll("–", "-").replaceAll(" ", "-")}`}
                        >
                          {p.risk}
                        </span>
                      </div>
                      <small>
                        {percent(p.rate)} avg ·{" "}
                        {p.id === "savings"
                          ? "None — your amount doesn't go down"
                          : `± ${p.swing}%`}
                      </small>
                    </div>
                    <Select.ItemIndicator>
                      <Check size={15} />
                    </Select.ItemIndicator>
                  </Select.Item>
                ))}
                <Select.Item
                  value="custom"
                  className="tools-select-option"
                  textValue="Custom rate…"
                >
                  <Select.ItemText>Custom rate…</Select.ItemText>
                  <Select.ItemIndicator>
                    <Check size={15} />
                  </Select.ItemIndicator>
                </Select.Item>
              </Select.Viewport>
            </Select.Content>
          </Select.Portal>
        </Select.Root>
      </div>
      {mix.id === "custom" && (
        <div className="custom-return-input">
          <SliderInput
            label="Your expected return (% per year)"
            value={mix.rate * 100}
            min={0}
            max={12}
            step={0.1}
            suffix="%"
            slider={false}
            onChange={(value) => onChange({ id: "custom", rate: value / 100 })}
            helper="Use this only if you know the return you want to test. Long-term returns above 8% are unlikely."
          />
        </div>
      )}
      <div className="investment-summary">
        <ShieldCheck size={18} className="investment-shield" aria-hidden="true" />
        {selected ? (
          <>
            <strong>
              {selected.name} · {percent(selected.rate)}{" "}
              {selected.id === "savings" ? "per year" : "average per year"} · {selected.risk} risk
            </strong>
            <p>
              {riskNote ??
                (selected.id === "savings"
                  ? "Your amount doesn't go down, but growth is slower."
                  : `In a bad year this could drop about ${selected.swing}%.`)}
            </p>
          </>
        ) : (
          <>
            <strong>Custom rate · {percent(mix.rate)} per year</strong>
            {riskNote && <p>{riskNote}</p>}
          </>
        )}
      </div>
      {onBandChange && mix.id !== "savings" && (
        <Toggle
          label="Show best / worst case"
          checked={band ?? false}
          onChange={onBandChange}
          help="Illustrative scenarios use the assumed return plus or minus 2 percentage points. They are not guaranteed bounds on outcomes."
        />
      )}
    </div>
  );
}
export function InflationBadge() {
  const inflation = useInflation();
  const month = inflation.month
    ? new Date(`${inflation.month}T12:00:00Z`).toLocaleDateString("en-CA", {
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      })
    : "";
  return (
    <div className="inflation-badge">
      <div className="inflation-badge-values">
        {inflation.isLoading ? (
          <span>Loading inflation…</span>
        ) : (
          <>
            <span>
              {inflation.headlineRate === null || inflation.isFallback
                ? "Headline CPI unavailable"
                : `Headline CPI: ${percent(inflation.headlineRate)} · ${month}`}
            </span>
            <span>
              {`Projection inflation: ${percent(inflation.rate)} · ${inflation.isFallback ? "Bank of Canada target fallback" : "capped at 1–3%"}`}
            </span>
            {!inflation.isFallback && <span className="inflation-source">Bank of Canada · updated automatically</span>}
          </>
        )}
      </div>
      <InfoPopover
        text="Headline CPI is the latest year-over-year Canadian inflation observation available through the Bank of Canada feed; the date shown is the observation month. Projection inflation uses that rate bounded between 1% and 3% for long-term calculations. If data cannot be fetched, headline CPI is unavailable and projections use the Bank of Canada’s 2% target. Projection inflation is an assumption, not an inflation forecast."
        label="About inflation"
      />
    </div>
  );
}
export function AnimatedMoney({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const previous = useRef(value);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) {
      if (ref.current) ref.current.textContent = money(value);
      previous.current = value;
      return;
    }
    const controls = animate(previous.current, value, {
      duration: 0.5,
      ease: "easeOut",
      onUpdate: (current) => {
        if (ref.current) ref.current.textContent = money(current);
      },
    });
    previous.current = value;
    return () => controls.stop();
  }, [value, reduced]);
  return <span ref={ref}>{money(value)}</span>;
}
export function ResultHero({
  value,
  title,
  subtitle,
  extra,
}: {
  value: number;
  title: string;
  subtitle: string;
  extra?: ReactNode;
}) {
  return (
    <div className="tool-card result-hero">
      <div className="result-eyebrow">
        <TrendingUp size={17} /> YOUR PROJECTION
      </div>
      <p className="hero-result-title">{title}</p>
      <div className="hero-result-number">
        <AnimatedMoney value={value} />
      </div>
      <p>{subtitle}</p>
      {extra}
      <small>{BEFORE_LABEL}</small>
    </div>
  );
}
export function StatRow({
  label,
  value,
  color,
  sub,
}: {
  label: string;
  value: string;
  color?: string;
  sub?: string;
}) {
  return (
    <div className="stat-row">
      <span className="stat-icon" aria-hidden="true">
        {label === "Amount invested" ? (
          <Wallet size={19} />
        ) : label === "Growth earned" ? (
          <TrendingUp size={19} />
        ) : label === "Total value" ? (
          <Sparkles size={19} />
        ) : (
          <CalendarDays size={19} />
        )}
      </span>
      <span className="stat-label">
        {color && <span className="stat-square" style={{ background: color }} />}
        {label}
      </span>
      <span>
        <strong>{value}</strong>
        {sub && <small>{sub}</small>}
      </span>
    </div>
  );
}
export function KpiCard({
  icon,
  label,
  value,
  sub,
  help,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  sub: string;
  help?: string;
}) {
  return (
    <div className="tool-card kpi-card">
      <div className="kpi-label">
        <span className="tool-icon">{icon}</span>
        <span>{label}</span>
        {help && <InfoPopover text={help} label={`About ${label}`} />}
      </div>
      <strong>{value}</strong>
      <small>{sub}</small>
    </div>
  );
}
export function InsightBox({ bullets }: { bullets: string[] }) {
  return (
    <div className="insight-box">
      <h3>
        <span className="tool-icon">
          <Lightbulb size={19} />
        </span>
        What this means
      </h3>
      <ul>
        {bullets.map((b) => (
          <li key={b}>{b}</li>
        ))}
      </ul>
    </div>
  );
}
