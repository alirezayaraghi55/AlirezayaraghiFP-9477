import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { InfoPopover } from "../controls";

/** Adds thousands separators to the whole-number part of a plain numeric string. */
const group = (digits: string) => digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
const countKept = (text: string) => (text.match(/[\d.]/g) ?? []).length;

function display(value: number | null, decimals: number, grouping: boolean, fixed: boolean) {
  if (value === null || !Number.isFinite(value)) return "";
  const text = fixed && !Number.isInteger(value) ? value.toFixed(decimals) : String(Number(value.toFixed(decimals)));
  if (!grouping) return text;
  const [int, dec] = text.split(".");
  return dec === undefined ? group(int) : `${group(int)}.${dec}`;
}

/** Keeps digits (and one "." when decimals are allowed), trims extra decimals and leading zeros, then groups. */
function clean(raw: string, decimals: number, grouping: boolean) {
  let int = "";
  let dec = "";
  let dot = false;
  for (const ch of raw) {
    if (ch >= "0" && ch <= "9") {
      if (dot) dec += ch;
      else int += ch;
    } else if (ch === "." && decimals > 0 && !dot) dot = true;
  }
  const stripped = int.replace(/^0+(?=\d)/, "");
  const removed = int.length - stripped.length;
  int = stripped === "" && dot ? "0" : stripped;
  dec = dec.slice(0, decimals);
  const text = `${grouping ? group(int) : int}${dot ? `.${dec}` : ""}`;
  return { text, removed };
}

/** Position in `text` just after the `count`-th digit or dot. */
function caretAfter(text: string, count: number) {
  if (count <= 0) return 0;
  let seen = 0;
  for (let i = 0; i < text.length; i++) {
    if (/[\d.]/.test(text[i])) seen++;
    if (seen === count) return i + 1;
  }
  return text.length;
}

export type NumericFieldProps = {
  label: string;
  /** Plain-English explanation shown in the ⓘ popover. */
  help: string;
  value: number | null;
  onChange: (value: number | null) => void;
  min?: number;
  max: number;
  /** Decimal places allowed while typing. */
  decimals?: number;
  /** Thousands separators ($500,000). */
  grouping?: boolean;
  /** Always show two decimals once typed (for payment amounts). */
  fixed?: boolean;
  prefix?: string;
  suffix?: string;
  /** Empty means "work it out for me" and reports null. */
  optional?: boolean;
  placeholder?: string;
  helper?: ReactNode;
  error?: string;
  inputMode?: "numeric" | "decimal";
  /** Formats the min/max in the "Kept within" hint. */
  formatLimit?: (value: number) => string;
};

/** Text input that formats as you type, keeps the caret in place and clamps to its range on blur. */
export function NumericField({
  label,
  help,
  value,
  onChange,
  min = 0,
  max,
  decimals = 0,
  grouping = false,
  fixed = false,
  prefix = "",
  suffix = "",
  optional = false,
  placeholder,
  helper,
  error,
  inputMode,
  formatLimit,
}: NumericFieldProps) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const editing = useRef(false);
  const caret = useRef<number | null>(null);
  const [draft, setDraft] = useState(() => display(value, decimals, grouping, fixed));
  const [hint, setHint] = useState("");
  useEffect(() => {
    if (!editing.current) setDraft(display(value, decimals, grouping, fixed));
  }, [value, decimals, grouping, fixed]);
  useLayoutEffect(() => {
    const input = inputRef.current;
    if (caret.current !== null && input && document.activeElement === input) {
      input.setSelectionRange(caret.current, caret.current);
    }
    caret.current = null;
  }, [draft]);

  const limit = (v: number) => formatLimit?.(v) ?? `${prefix}${display(v, decimals, grouping, false)}${suffix}`;
  const parse = (text: string) => {
    const plain = text.replaceAll(",", "");
    if (plain === "" || plain === ".") return null;
    const n = Number(plain);
    return Number.isFinite(n) ? n : null;
  };
  const commit = () => {
    editing.current = false;
    const parsed = parse(draft);
    if (parsed === null) {
      if (optional) {
        setDraft("");
        setHint("");
        onChange(null);
      } else {
        setDraft(display(value, decimals, grouping, fixed));
        setHint("");
      }
      return;
    }
    const clamped = Math.min(max, Math.max(min, parsed));
    setHint(clamped !== parsed ? `Kept within ${limit(min)}–${limit(max)}.` : "");
    setDraft(display(clamped, decimals, grouping, fixed));
    if (clamped !== value) onChange(clamped);
  };
  const describedBy = [helper ? `${id}-helper` : "", error ? `${id}-error` : "", hint ? `${id}-hint` : ""]
    .filter(Boolean)
    .join(" ");
  return (
    <div className={`slider-input m-field${error ? " has-error" : ""}`}>
      <div className="control-title">
        <label htmlFor={id}>{label}</label>
        <InfoPopover text={help} label={`About ${label}`} />
      </div>
      <div className="number-input">
        {prefix && <span aria-hidden="true">{prefix}</span>}
        <input
          ref={inputRef}
          id={id}
          aria-label={label}
          type="text"
          inputMode={inputMode ?? (decimals > 0 ? "decimal" : "numeric")}
          autoComplete="off"
          spellCheck={false}
          value={draft}
          placeholder={placeholder}
          aria-invalid={error ? "true" : undefined}
          aria-describedby={describedBy || undefined}
          onFocus={() => {
            editing.current = true;
          }}
          onChange={(event) => {
            const raw = event.target.value;
            const at = event.target.selectionStart ?? raw.length;
            const { text, removed } = clean(raw, decimals, grouping);
            const kept = Math.max(0, countKept(clean(raw.slice(0, at), decimals, false).text) - removed);
            caret.current = caretAfter(text, kept);
            setDraft(text);
            const parsed = parse(text);
            if (parsed === null) {
              if (optional) onChange(null);
              setHint("");
              return;
            }
            if (parsed >= min && parsed <= max) {
              setHint("");
              onChange(parsed);
            } else setHint(parsed > max ? `The most this accepts is ${limit(max)}.` : `The least this accepts is ${limit(min)}.`);
          }}
          onBlur={commit}
          onKeyDown={(event) => {
            if (event.key === "Enter") commit();
          }}
        />
        {suffix && <span aria-hidden="true">{suffix}</span>}
      </div>
      {helper && (
        <p className="helper" id={`${id}-helper`}>
          {helper}
        </p>
      )}
      {error && (
        <p className="field-error" id={`${id}-error`} role="alert">
          {error}
        </p>
      )}
      {hint && (
        <output className="helper" id={`${id}-hint`} aria-live="polite">
          {hint}
        </output>
      )}
    </div>
  );
}

type Shared = Omit<NumericFieldProps, "value" | "onChange" | "optional" | "grouping" | "prefix">;

const moneyLimit = (v: number) => `$${group(String(Math.round(v)))}`;

/** Dollar amount, formatted as you type ($500,000). */
export function CurrencyInput({
  value,
  onChange,
  cents = false,
  ...rest
}: Shared & { value: number; onChange: (v: number) => void; cents?: boolean }) {
  return (
    <NumericField
      {...rest}
      value={value}
      onChange={(v) => v !== null && onChange(v)}
      grouping
      prefix="$"
      decimals={cents ? 2 : 0}
      fixed={cents}
      formatLimit={moneyLimit}
    />
  );
}

/** Dollar amount that may be left blank to use an automatic estimate. */
export function OptionalCurrencyInput({
  value,
  onChange,
  cents = false,
  ...rest
}: Shared & { value: number | null; onChange: (v: number | null) => void; cents?: boolean }) {
  return (
    <NumericField
      {...rest}
      value={value}
      onChange={onChange}
      optional
      grouping
      prefix="$"
      decimals={cents ? 2 : 0}
      fixed={cents}
      formatLimit={moneyLimit}
    />
  );
}

/** Percentage in screen units: 5 means 5%. */
export function PercentInput({
  value,
  onChange,
  decimals = 2,
  ...rest
}: Omit<Shared, "suffix"> & { value: number; onChange: (v: number) => void }) {
  return (
    <NumericField
      {...rest}
      value={value}
      onChange={(v) => v !== null && onChange(v)}
      decimals={decimals}
      suffix="%"
    />
  );
}

/** Whole or decimal number with a unit, such as years or months. */
export function NumberField({
  value,
  onChange,
  ...rest
}: Shared & { value: number; onChange: (v: number) => void }) {
  return <NumericField {...rest} value={value} onChange={(v) => v !== null && onChange(v)} />;
}

/** Segmented choice built on native radio buttons, so arrow keys and screen readers work as expected. */
export function Segmented<T extends string>({
  label,
  help,
  value,
  onChange,
  options,
  helper,
  columns,
}: {
  label: string;
  help: string;
  value: T;
  onChange: (value: T) => void;
  options: readonly { value: T; label: string }[];
  helper?: ReactNode;
  /** Number of columns; defaults to one row with every option. */
  columns?: number;
}) {
  const name = useId();
  return (
    <fieldset className="m-segmented">
      <legend className="control-title">
        <span>{label}</span>
        <InfoPopover text={help} label={`About ${label}`} />
      </legend>
      <div
        className="m-segmented-options"
        style={{ gridTemplateColumns: `repeat(${columns ?? options.length}, minmax(0, 1fr))` }}
      >
        {options.map((option) => (
          <label key={option.value} className={option.value === value ? "selected" : undefined}>
            <input
              type="radio"
              name={name}
              aria-label={option.label}
              value={option.value}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
      {helper && <p className="helper">{helper}</p>}
    </fieldset>
  );
}

const YES_NO = [
  { value: "yes", label: "Yes" },
  { value: "no", label: "No" },
] as const;

export function YesNo({
  label,
  help,
  value,
  onChange,
  helper,
}: {
  label: string;
  help: string;
  value: boolean;
  onChange: (value: boolean) => void;
  helper?: ReactNode;
}) {
  return (
    <Segmented
      label={label}
      help={help}
      value={value ? "yes" : "no"}
      onChange={(v) => onChange(v === "yes")}
      options={YES_NO}
      helper={helper}
    />
  );
}

/** Small heading that groups related inputs in the inputs card. */
export function FieldGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="m-field-group">
      <h3 className="m-field-group-title">{title}</h3>
      {children}
    </div>
  );
}
