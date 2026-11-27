import { useEffect, useState } from "react";
export function matchesStoredShape(data: unknown, example: unknown, key = ""): boolean {
  if (example === null)
    return (
      data === null ||
      (typeof data === "number" && Number.isFinite(data) && data >= 0 && data <= 10000000)
    );
  if (typeof example === "number") {
    if (typeof data !== "number" || !Number.isFinite(data) || data < 0) return false;
    const limits: Record<string, number> = {
      age: 74,
      retireAge: 75,
      life: 110,
      years: 50,
      rate: 0.12,
      frequency: 52,
      residency: 74,
      worked: 60,
      monthly: 30000,
      totalMonthly: 10000,
    };
    if (data > (limits[key] ?? 10000000)) return false;
    return key !== "frequency" || [1, 4, 12, 26, 52].includes(data);
  }
  if (Array.isArray(example)) {
    if (!Array.isArray(data) || !data.length || data.length > 5) return false;
    if (key === "people" && data.length !== 2) return false;
    return data.every(
      (item) => matchesStoredShape(item, example[0]) && (key !== "children" || item.age <= 17),
    );
  }
  if (typeof example === "object") {
    if (!data || typeof data !== "object" || Array.isArray(data)) return false;
    if (["mix", "pre", "post"].includes(key)) {
      const mix = data as Record<string, unknown>;
      return typeof mix.id === "string" && matchesStoredShape(mix.rate, 0, "rate");
    }
    return Object.entries(example).every(([name, value]) =>
      matchesStoredShape((data as Record<string, unknown>)[name], value, name),
    );
  }
  return typeof data === typeof example;
}
export function readStored<T>(
  key: string,
  fallback: T,
  validate?: (data: unknown) => data is T,
): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const data = JSON.parse(raw);
    return (validate ? validate(data) : matchesStoredShape(data, fallback)) ? data : fallback;
  } catch {
    return fallback;
  }
}
export function writeStored(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* Local persistence is optional. */
  }
}
export function useToolsState<T>(
  key: string,
  initial: () => T,
  validate?: (data: unknown) => data is T,
) {
  const [state, setState] = useState<T>(() => readStored(key, initial(), validate));
  useEffect(() => writeStored(key, state), [key, state]);
  return [state, setState] as const;
}
export function useDebounced<T>(value: T, delay = 150) {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timeout = setTimeout(() => setSettled(value), delay);
    return () => clearTimeout(timeout);
  }, [value, delay]);
  return settled;
}
