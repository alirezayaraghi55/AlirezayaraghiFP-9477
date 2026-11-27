import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Calculator inputs kept in the query string with short keys.
 * Values equal to the default are left out, invalid values fall back to the default,
 * and nothing is written to localStorage.
 */
export type Codec<T> = {
  /** Returns undefined when the raw value is missing or invalid. */
  parse: (raw: string) => T | undefined;
  format: (value: T) => string;
};

const formatNumber = (v: number) => String(Number(v.toFixed(4)));

export const numberCodec = (min: number, max: number): Codec<number> => ({
  parse: (raw) => {
    if (raw.trim() === "") return undefined;
    const n = Number(raw);
    return Number.isFinite(n) && n >= min && n <= max ? n : undefined;
  },
  format: formatNumber,
});

/** A number or null ("auto"). Null is written as "auto" when the default is a number. */
export const optionalNumberCodec = (min: number, max: number): Codec<number | null> => ({
  parse: (raw) => (raw === "auto" ? null : numberCodec(min, max).parse(raw)),
  format: (v) => (v === null ? "auto" : formatNumber(v)),
});

export const booleanCodec: Codec<boolean> = {
  parse: (raw) => (raw === "1" ? true : raw === "0" ? false : undefined),
  format: (v) => (v ? "1" : "0"),
};

export const enumCodec = <T extends string>(values: readonly T[]): Codec<T> => ({
  parse: (raw) => (values as readonly string[]).includes(raw) ? (raw as T) : undefined,
  format: (v) => v,
});

export type Codecs<S> = { [K in keyof S]: Codec<S[K]> };

export function decodeState<S extends Record<string, unknown>>(search: string, defaults: S, codecs: Codecs<S>): S {
  const params = new URLSearchParams(search);
  const out = { ...defaults };
  for (const key of Object.keys(codecs) as (keyof S & string)[]) {
    const raw = params.get(key);
    if (raw === null) continue;
    const value = codecs[key].parse(raw);
    if (value !== undefined) out[key] = value;
  }
  return out;
}

export function encodeState<S extends Record<string, unknown>>(state: S, defaults: S, codecs: Codecs<S>): string {
  const params = new URLSearchParams();
  for (const key of Object.keys(codecs) as (keyof S & string)[]) {
    const text = codecs[key].format(state[key]);
    if (text !== codecs[key].format(defaults[key])) params.set(key, text);
  }
  return params.toString();
}

const urlFor = (query: string) => `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`;

export function useUrlState<S extends Record<string, unknown>>(defaults: S, codecs: Codecs<S>, delay = 250) {
  const [state, setState] = useState<S>(() =>
    typeof window === "undefined" ? defaults : decodeState(window.location.search, defaults, codecs),
  );
  const defaultsRef = useRef(defaults);
  const codecsRef = useRef(codecs);
  useEffect(() => {
    const timer = setTimeout(() => {
      const query = encodeState(state, defaultsRef.current, codecsRef.current);
      if (query !== window.location.search.replace(/^\?/, "")) window.history.replaceState(window.history.state, "", urlFor(query));
    }, delay);
    return () => clearTimeout(timer);
  }, [state, delay]);

  const set = useCallback(<K extends keyof S>(key: K, value: S[K]) => setState((s) => ({ ...s, [key]: value })), []);
  const patch = useCallback((next: Partial<S>) => setState((s) => ({ ...s, ...next })), []);
  const reset = useCallback(() => {
    window.history.replaceState(window.history.state, "", urlFor(""));
    setState(defaultsRef.current);
  }, []);
  /** Full link to the current inputs, independent of the debounced URL write. */
  const shareUrl = useCallback(() => {
    const query = encodeState(state, defaultsRef.current, codecsRef.current);
    return `${window.location.origin}${window.location.pathname}${query ? `?${query}` : ""}`;
  }, [state]);
  return { state, set, patch, reset, shareUrl };
}
