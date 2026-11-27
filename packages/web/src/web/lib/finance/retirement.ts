import { minimumPassing } from "./solvers";
import {
  BASE_YEAR,
  CPP_MAX_65,
  OAS_MAX_65_74,
  OAS_CLAWBACK_THRESHOLD,
  YMPE,
  SALARY_GROWTH,
  figureAt,
} from "../constants";
import { monthlyRate } from "./growth";
import { balancedMix, conservativeMix, type Mix } from "../portfolios";
export type Person = {
  age: number;
  retireAge: number;
  life: number;
  income: number;
  residency: number;
  worked: number;
  saved: number;
  monthly: number;
  hasPension: boolean;
  pension: number;
  indexed: boolean;
};
export type RetirementInput = {
  married: boolean;
  joint: boolean;
  people: Person[];
  pre: Mix;
  post: Mix;
  postManual: boolean;
  goal: number;
  goalManual: boolean;
};
export const defaultPerson = (): Person => ({
  age: 40,
  retireAge: 65,
  life: 90,
  income: 80000,
  residency: 22,
  worked: 18,
  saved: 50000,
  monthly: 1000,
  hasPension: false,
  pension: 0,
  indexed: false,
});
export const retirementDefaults = (): RetirementInput => ({
  married: false,
  joint: false,
  people: [defaultPerson(), defaultPerson()],
  pre: balancedMix,
  post: conservativeMix(balancedMix),
  postManual: false,
  goal: 4650,
  goalManual: false,
});
export const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
export const cppAdjustment = (age: number) =>
  age < 65 ? 1 - 0.006 * (65 - age) * 12 : 1 + 0.007 * (age - 65) * 12;
export const oasResidencyRatio = (years: number) => (years < 10 ? 0 : Math.min(years, 40) / 40);
export const oasAgeMultiplier = (age: number) => (age >= 75 ? 1.1 : 1);
export const oasReduction = (annualIncome: number, threshold: number, annualOas: number) =>
  Math.min(annualOas, Math.max(0, (annualIncome - threshold) * 0.15));
export function cppAtStart(person: Person, inflation: number) {
  const start = clamp(person.retireAge, 60, 70);
  const years = Math.min(person.worked + Math.max(person.retireAge - person.age, 0), 39);
  const y65 = BASE_YEAR + 65 - person.age;
  return (
    figureAt(CPP_MAX_65, y65) *
    (years / 39) *
    Math.min(person.income / YMPE.base, 1) *
    cppAdjustment(start) *
    (1 + inflation) ** (start - 65)
  );
}
export function oasAtStart(person: Person, inflation: number) {
  const start = clamp(person.retireAge, 65, 70);
  const years = Math.min(person.residency + Math.max(65 - person.age, 0), 40);
  const y65 = BASE_YEAR + 65 - person.age;
  return (
    figureAt(OAS_MAX_65_74, y65) *
    oasResidencyRatio(years) *
    (1 + 0.006 * (start - 65) * 12) *
    (1 + inflation) ** (start - 65)
  );
}
export function benefitsAt(person: Person, elapsedYears: number, inflation: number) {
  const age = person.age + elapsedYears;
  const cppStart = clamp(person.retireAge, 60, 70);
  const oasStart = clamp(person.retireAge, 65, 70);
  const cpp =
    age + 1e-8 >= cppStart
      ? cppAtStart(person, inflation) *
        (1 + inflation) ** Math.max(0, Math.floor(age - cppStart + 1e-8))
      : 0;
  const oas =
    age + 1e-8 >= oasStart
      ? oasAtStart(person, inflation) *
        (1 + inflation) ** Math.max(0, Math.floor(age - oasStart + 1e-8)) *
        oasAgeMultiplier(age)
      : 0;
  const pension =
    person.hasPension && age + 1e-8 >= person.retireAge
      ? person.pension *
        (1 + inflation) ** (person.retireAge - person.age) *
        (person.indexed ? (1 + inflation) ** Math.floor(age - person.retireAge + 1e-8) : 1)
      : 0;
  return { cpp, oas, pension };
}
export type RetirementPoint = {
  age: number;
  year: number;
  balance: number;
  todayDollars: number;
  totalContributed: number;
  growth: number;
  cpp: number;
  oas: number;
  pension: number;
  withdrawal: number;
  shortfall: number;
  goal: number;
  reduction: number;
  retired: boolean;
  extra: boolean;
};
export type RetirementResult = {
  points: RetirementPoint[];
  plannedAge: number;
  plannedYears: number;
  endAge: number;
  firstRetirementAge: number;
  firstRetirementYears: number;
  savingsAtRetirement: number;
  firstBenefits: {
    cpp: number;
    oas: number;
    pension: number;
    withdrawal: number;
    goal: number;
    people: { cpp: number; oas: number; pension: number }[];
  };
  ageMoneyRunsOut: number | null;
  balanceAt90: number;
  balanceAtLifeExpectancy: number;
  shortfallThroughPlan: number;
  totalShortfall: number;
  monthlyReduction: number;
};
export function retirementProjection(input: RetirementInput, inflation: number): RetirementResult {
  const people = input.people.slice(0, input.joint ? 2 : 1),
    primary = people[0];
  const plannedYears = Math.max(...people.map((p) => p.life - p.age));
  const endYears = Math.max(plannedYears, 95 - primary.age);
  const firstRetYears = Math.min(...people.map((p) => p.retireAge - p.age));
  let balance = people.reduce((s, p) => s + p.saved, 0),
    contributed = balance;
  let savingsAtRetirement = firstRetYears === 0 ? balance : 0;
  let ageMoneyRunsOut: number | null = null;
  let balanceAt90 = 0,
    balanceAtLifeExpectancy = 0,
    shortfallThroughPlan = 0,
    totalShortfall = 0,
    maxReduction = 0;
  const firstBenefits = {
    cpp: 0,
    oas: 0,
    pension: 0,
    withdrawal: 0,
    goal: 0,
    people: people.map(() => ({ cpp: 0, oas: 0, pension: 0 })),
  };
  const points: RetirementPoint[] = [
    {
      age: primary.age,
      year: BASE_YEAR,
      balance,
      todayDollars: balance,
      totalContributed: contributed,
      growth: 0,
      cpp: 0,
      oas: 0,
      pension: 0,
      withdrawal: 0,
      shortfall: 0,
      goal: input.goal,
      reduction: 0,
      retired: firstRetYears === 0,
      extra: false,
    },
  ];
  let annual = { cpp: 0, oas: 0, pension: 0, withdrawal: 0, shortfall: 0, goal: 0, reduction: 0 };
  for (let t = 0; t < endYears * 12; t++) {
    const elapsed = t / 12,
      elapsedInt = Math.floor(elapsed);
    const retired = elapsed >= firstRetYears;
    const rate = monthlyRate(retired ? input.post.rate : input.pre.rate);
    for (const p of people) {
      if (p.age + elapsed < p.retireAge) {
        const deposit = p.monthly * (1 + SALARY_GROWTH) ** elapsedInt;
        balance += deposit;
        contributed += deposit;
      }
    }
    const benefit = people.map((p) => benefitsAt(p, elapsed, inflation));
    const goal = input.goal * (1 + inflation) ** elapsedInt;
    let withdrawal = 0,
      paid = 0,
      shortfall = 0,
      reduction = 0;
    if (retired) {
      const cpp = benefit.reduce((s, b) => s + b.cpp, 0),
        pension = benefit.reduce((s, b) => s + b.pension, 0),
        grossOas = benefit.reduce((s, b) => s + b.oas, 0);
      const salaryShare = people.reduce(
        (s, p) =>
          s +
          (p.age + elapsed < p.retireAge
            ? ((p.income * (1 + SALARY_GROWTH) ** elapsedInt) / 12) * 0.7
            : 0),
        0,
      );
      // Solve the feedback between the planned portfolio withdrawal and OAS reduction.
      withdrawal = Math.max(goal - cpp - grossOas - pension - salaryShare, 0);
      let reductions = benefit.map(() => 0);
      for (let iteration = 0; iteration < 100; iteration++) {
        reductions = benefit.map(
          (b) =>
            oasReduction(
              (b.cpp + b.oas + b.pension + (0.6 * withdrawal) / people.length) * 12,
              figureAt(OAS_CLAWBACK_THRESHOLD, BASE_YEAR + elapsedInt),
              b.oas * 12,
            ) / 12,
        );
        reduction = reductions.reduce((s, r) => s + r, 0);
        const next = Math.max(goal - cpp - grossOas + reduction - pension - salaryShare, 0);
        if (Math.abs(next - withdrawal) < 0.000001) {
          withdrawal = next;
          break;
        }
        withdrawal = next;
      }
      benefit.forEach((b, index) => {
        b.oas = Math.max(0, b.oas - reductions[index]);
      });
      paid = Math.min(balance, withdrawal);
      shortfall = Math.max(0, withdrawal - paid);
      balance -= paid;
      if (shortfall > 0.000001 && ageMoneyRunsOut === null) ageMoneyRunsOut = primary.age + elapsed;
      if (elapsed < plannedYears) shortfallThroughPlan += shortfall;
      totalShortfall += shortfall;
      maxReduction = Math.max(maxReduction, reduction);
      if (elapsed >= firstRetYears && elapsed < firstRetYears + 1) {
        firstBenefits.cpp += cpp / 12;
        firstBenefits.oas += (grossOas - reduction) / 12;
        firstBenefits.pension += pension / 12;
        firstBenefits.withdrawal += paid / 12;
        firstBenefits.goal += goal / 12;
        benefit.forEach((b, k) => {
          firstBenefits.people[k].cpp += b.cpp / 12;
          firstBenefits.people[k].oas += b.oas / 12;
          firstBenefits.people[k].pension += b.pension / 12;
        });
      }
    }
    balance = Math.max(0, balance * (1 + rate));
    const cpp = benefit.reduce((s, b) => s + b.cpp, 0),
      oas = benefit.reduce((s, b) => s + b.oas, 0),
      pension = benefit.reduce((s, b) => s + b.pension, 0);
    annual.cpp += retired ? cpp / 12 : 0;
    annual.oas += retired ? oas / 12 : 0;
    annual.pension += retired ? pension / 12 : 0;
    annual.withdrawal += paid / 12;
    annual.shortfall += shortfall;
    annual.goal += goal / 12;
    annual.reduction += reduction / 12;
    if (t + 1 === firstRetYears * 12) savingsAtRetirement = balance;
    if ((t + 1) % 12 === 0) {
      const elapsedEnd = (t + 1) / 12,
        age = primary.age + elapsedEnd;
      points.push({
        age,
        year: BASE_YEAR + elapsedEnd,
        balance,
        todayDollars: balance / (1 + inflation) ** elapsedEnd,
        totalContributed: contributed,
        growth: balance - contributed,
        ...annual,
        retired: elapsedEnd > firstRetYears,
        extra: elapsedEnd > plannedYears,
      });
      if (age === 90) balanceAt90 = balance;
      if (elapsedEnd === plannedYears) balanceAtLifeExpectancy = balance;
      annual = { cpp: 0, oas: 0, pension: 0, withdrawal: 0, shortfall: 0, goal: 0, reduction: 0 };
    }
  }
  return {
    points,
    plannedAge: primary.age + plannedYears,
    plannedYears,
    endAge: primary.age + endYears,
    firstRetirementAge: primary.age + firstRetYears,
    firstRetirementYears: firstRetYears,
    savingsAtRetirement,
    firstBenefits,
    ageMoneyRunsOut,
    balanceAt90,
    balanceAtLifeExpectancy,
    shortfallThroughPlan,
    totalShortfall,
    monthlyReduction: maxReduction,
  };
}
export function solveExtraSavings(input: RetirementInput, inflation: number): number | null {
  const works = (extra: number) =>
    retirementProjection(
      {
        ...input,
        people: input.people.map((p) => ({
          ...p,
          monthly: p.monthly + extra / (input.joint ? 2 : 1),
        })),
      },
      inflation,
    ).shortfallThroughPlan < 0.001;
  const units = minimumPassing(2000, (unit) => works(unit * 10));
  return units === null ? null : units * 10;
}
export function solveRetireLater(input: RetirementInput, inflation: number): number | null {
  const people = input.people.slice(0, input.joint ? 2 : 1);
  const maximum = Math.min(...people.map((p) => 75 - p.retireAge));
  for (let years = 0; years <= maximum; years++) {
    const altered = {
      ...input,
      people: input.people.map((p) => ({ ...p, retireAge: p.retireAge + years })),
    };
    if (retirementProjection(altered, inflation).shortfallThroughPlan < 0.001) return years;
  }
  return null;
}
