import { useEffect, useState } from "react";
import { matchesStoredShape, writeStored } from "./useToolsState";
import {
  SCHOOL_TYPES,
  createChild,
  educationDefaults,
  migrateEducationInput,
  type Child,
  type EducationInput,
} from "../lib/finance/education";

export const EDUCATION_STORAGE_KEY = "ali-education-v1";
export const PROVINCES = [
  { value: "ON", label: "Ontario" },
  { value: "BC", label: "British Columbia" },
  { value: "QC", label: "Quebec" },
  { value: "other", label: "Another province or territory" },
] as const;

/** Only the fields that existed before the upgrade are required in saved data. */
const legacyExample = () => {
  const { children, totalMonthly, cost, resp, glide, band } = educationDefaults();
  const { id, name, age, saved, monthly, locked, mix, manualMix } = children[0];
  return {
    children: [{ id, name, age, saved, monthly, locked, mix, manualMix }],
    totalMonthly,
    cost,
    resp,
    glide,
    band,
  };
};

const inRange = (value: unknown, min: number, max: number) =>
  typeof value === "number" && Number.isFinite(value) && value >= min && value <= max;
const cleanCost = (value: unknown) =>
  value === null || value === undefined ? null : inRange(value, 0, 10000000) ? (value as number) : null;

function sanitizeChild(raw: Record<string, unknown>, index: number): Child {
  const base = createChild(index);
  const child = raw as unknown as Child;
  return {
    ...base,
    ...child,
    cost: cleanCost(raw.cost),
    grantsReceived: inRange(raw.grantsReceived, 0, 7200) ? (raw.grantsReceived as number) : 0,
    qesiReceived: inRange(raw.qesiReceived, 0, 3600) ? (raw.qesiReceived as number) : 0,
    bcReceived: typeof raw.bcReceived === "boolean" ? raw.bcReceived : false,
    eligible16: typeof raw.eligible16 === "boolean" ? raw.eligible16 : false,
    respContributionsReceived: inRange(raw.respContributionsReceived, 0, 50000)
      ? (raw.respContributionsReceived as number)
      : 0,
  };
}

/**
 * Reads a saved education plan. Old plans keep every choice; new optional fields
 * that are missing or invalid fall back to defaults instead of resetting the plan.
 */
export function parseEducationState(data: unknown): EducationInput | null {
  if (!matchesStoredShape(data, legacyExample())) return null;
  const raw = data as Record<string, unknown> & { children: Record<string, unknown>[] };
  const defaults = educationDefaults();
  const schoolTypes: readonly string[] = SCHOOL_TYPES.map((type) => type.value);
  const provinces: readonly string[] = PROVINCES.map((province) => province.value);
  const value: EducationInput = {
    ...(raw as unknown as EducationInput),
    children: raw.children.map(sanitizeChild),
    educationInflation: inRange(raw.educationInflation, 0, 0.1)
      ? (raw.educationInflation as number)
      : defaults.educationInflation,
    catchUp: typeof raw.catchUp === "boolean" ? raw.catchUp : defaults.catchUp,
    province:
      typeof raw.province === "string" && provinces.includes(raw.province)
        ? raw.province
        : defaults.province,
    schoolType:
      typeof raw.schoolType === "string" && schoolTypes.includes(raw.schoolType)
        ? raw.schoolType
        : undefined,
    dollarView: raw.dollarView === "today" ? "today" : "future",
  };
  return migrateEducationInput(value);
}

export function readEducationState(): EducationInput {
  try {
    const raw = localStorage.getItem(EDUCATION_STORAGE_KEY);
    if (!raw) return educationDefaults();
    return parseEducationState(JSON.parse(raw)) ?? educationDefaults();
  } catch {
    return educationDefaults();
  }
}

export function useEducationState() {
  const [state, setState] = useState<EducationInput>(readEducationState);
  useEffect(() => writeStored(EDUCATION_STORAGE_KEY, state), [state]);
  return [state, setState] as const;
}
