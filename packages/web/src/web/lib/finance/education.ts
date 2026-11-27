import { minimumPassing } from "./solvers";
import { monthlyRate } from "./growth";
import { BASE_YEAR } from "../constants";
import { educationMix, scenarioMix, type Mix } from "../portfolios";
import { EDUCATION_RULES as R } from "./education-rules";
export type Child = {
  id: string; name: string; age: number; saved: number; monthly: number;
  locked: boolean; mix: Mix; manualMix: boolean; cost: number | null;
  grantsReceived?: number; qesiReceived?: number; bcReceived?: boolean;
  eligible16?: boolean; respContributionsReceived?: number;
};
export type EducationInput = {
  children: Child[]; totalMonthly: number; cost: number; resp: boolean; glide: boolean; band: boolean;
  educationInflation?: number; catchUp?: boolean; province?: string;
  schoolType?: string; dollarView?: "future" | "today";
};
export type EducationAssumptions = Pick<EducationInput, "cost" | "resp" | "glide" | "catchUp" | "province">;
export const createChild = (index: number, monthly = 200): Child => {
  const age = index === 0 ? 5 : index === 1 ? 2 : 0;
  return { id: `child-${index + 1}`, name: `Child ${index + 1}`, age, saved: 0, monthly,
    locked: false, mix: educationMix(18 - age), manualMix: false, cost: null,
    grantsReceived: 0, qesiReceived: 0, bcReceived: false, eligible16: false, respContributionsReceived: 0 };
};
export const educationDefaults = (): EducationInput => ({
  children: [createChild(0)], totalMonthly: 200, cost: 28000, resp: true, glide: true, band: true,
  educationInflation: R.inflation, catchUp: false, province: "ON", schoolType: "university-away", dollarView: "future",
});
export const SCHOOL_TYPES = [
  { value: "college-home", label: "College, living at home", cost: R.costs.collegeHome },
  { value: "university-home", label: "University, living at home", cost: R.costs.universityHome },
  { value: "university-away", label: "University, living away", cost: R.costs.universityAway },
  { value: "custom", label: "Custom amount", cost: null },
] as const;
export const schoolTypeForCost = (cost: number) =>
  SCHOOL_TYPES.find((type) => type.cost === cost)?.value ?? "custom";
/** With one child there is one school choice: move a child-specific cost to the family setting. */
export function singleChildCost(value: EducationInput): EducationInput {
  const [child] = value.children;
  if (value.children.length !== 1 || child.cost === null) return value;
  return { ...value, cost: child.cost, schoolType: schoolTypeForCost(child.cost), children: [{ ...child, cost: null }] };
}
/** Upgrade persisted plans without discarding their existing choices. */
export function migrateEducationInput(value: EducationInput): EducationInput {
  return singleChildCost({ ...educationDefaults(), ...value, schoolType: value.schoolType ?? schoolTypeForCost(value.cost),
    children: value.children.map((child, index) => ({ ...createChild(index), ...child })) });
}
export function splitChildren(children: Child[], total: number): Child[] {
  if (children.length === 1) return [{ ...children[0], monthly: total, locked: false }];
  const locked = children.filter(c => c.locked).reduce((s,c) => s+c.monthly,0);
  const free = children.filter(c => !c.locked).length;
  const share = free ? Math.max(0,total-locked)/free : 0;
  return children.map(c => c.locked ? c : { ...c, monthly: share });
}
export const glideRate = (rate: number, yearsLeft: number, glide: boolean) => {
  if (!glide) return rate;
  const target = Math.min(rate, R.glideTarget);
  return target + (rate-target)*Math.max(0,Math.min(1,yearsLeft/R.glideYears));
};
export type EducationPoint = {
  age: number; year: number; balance: number; initial: number; contributions: number; grant: number;
  provincialGrant: number; growth: number; withdrawal: number; shortfall: number; goal: number; todayDollars: number;
};
export type EducationResult = {
  points: EducationPoint[]; needed: number; neededToday: number; savingsAt18: number;
  contributions: number; grant: number; provincialGrant: number; nonRespContributions: number;
  growth: number; schoolGrowth: number; paid: number; paidToday: number;
  shortfall: number; shortfallToday: number; funded: number; surplus: number; startYear: number;
};
export function educationProjection(child: Child, input: EducationAssumptions, inflation: number): EducationResult {
  const years = Math.max(0,18-child.age), cost = child.cost ?? input.cost;
  const costs = Array.from({ length: 4 },(_,k) => cost*(1+inflation)**(years+k));
  const needed = costs.reduce((s,c)=>s+c,0);
  const birthYear = BASE_YEAR-child.age;
  const priorGrant = child.grantsReceived ?? 0, priorQesi = child.qesiReceived ?? 0;
  let balance=child.saved, contributions=0, grant=0, provincialGrant=0,
    respContributions=child.respContributionsReceived ?? 0, nonRespContributions=0;
  let yearlyContributions=0, yearlyGrant=0, yearlyQesi=0;
  let bcPaid=child.bcReceived ?? false;
  // 16–17 eligibility: $2,000 before the year the child turns 15 ends, or $100+ in any 4 years before 16.
  let contributedBefore16=child.respContributionsReceived ?? 0, yearsWith100=0, eligible16=child.eligible16===true;
  const points: EducationPoint[] = [{ age:child.age, year:BASE_YEAR, balance, initial:child.saved,
    contributions:0,grant:0,provincialGrant:0,growth:0,withdrawal:0,shortfall:0,goal:needed,todayDollars:balance }];
  for(let t=0;t<years*12;t++) {
    const y=Math.floor(t/12), age=child.age+y, calendarYear=BASE_YEAR+y;
    if(t%12===0) {
      if(t>0 && age-1<16 && yearlyContributions>=100) yearsWith100++;
      if(age>=16 && (contributedBefore16>=2000 || yearsWith100>=4)) eligible16=true;
      yearlyContributions=0; yearlyGrant=0; yearlyQesi=0;
      if(input.resp && input.province==="BC" && !bcPaid && age>=R.bc.minAge && age<R.bc.maxAgeExclusive) {
        balance+=R.bc.amount; provincialGrant+=R.bc.amount; bcPaid=true;
      }
    }
    balance+=child.monthly; contributions+=child.monthly;
    const grantEligible=age<16 || eligible16;
    const accumulatedRoom=Math.max(0,(calendarYear-Math.max(birthYear,R.cesg.roomStart)+1)*R.cesg.annual-priorGrant-grant);
    const cap=input.catchUp ? R.cesg.catchUpAnnual : R.cesg.annual;
    // Allocate grant-eligible contributions to the RESP first. Additional saving is
    // modelled outside the RESP, so the full-funding solver never requires overcontribution.
    const annualRespLimit=cap/R.cesg.rate;
    const eligible=input.resp ? Math.max(0,Math.min(child.monthly,annualRespLimit-yearlyContributions,
      R.respLifetimeContributions-respContributions)) : 0;
    respContributions+=eligible; yearlyContributions+=eligible;
    if(age<16) contributedBefore16+=eligible;
    nonRespContributions+=child.monthly-eligible;
    const amount=input.resp && grantEligible ? Math.max(0,Math.min(eligible*R.cesg.rate,cap-yearlyGrant,
      R.cesg.lifetime-priorGrant-grant,accumulatedRoom)) : 0;
    yearlyGrant+=amount;grant+=amount;balance+=amount;
    if(input.resp && input.province==="QC" && grantEligible) {
      const q=Math.max(0,Math.min(eligible*R.qesi.rate,R.qesi.annual-yearlyQesi,R.qesi.lifetime-priorQesi-provincialGrant-yearlyQesi));
      yearlyQesi+=q;
    }
    // Provincial QESI is a yearly estimate, deposited at the end of each model year.
    balance*=1+monthlyRate(glideRate(child.mix.rate,years-t/12,input.glide));
    if((t+1)%12===0) {
      if(input.resp && input.province==="QC") {balance+=yearlyQesi;provincialGrant+=yearlyQesi;}
      const y=(t+1)/12;
      points.push({age:child.age+y,year:BASE_YEAR+y,balance,initial:child.saved,contributions,grant,provincialGrant,
        growth:balance-child.saved-contributions-grant-provincialGrant,withdrawal:0,shortfall:0,goal:needed,
        todayDollars:balance/(1+inflation)**y});
    }
  }
  const savingsAt18=balance, growth=balance-child.saved-contributions-grant-provincialGrant;
  let paid=0, shortfall=0, schoolGrowth=0, paidToday=0,shortfallToday=0;
  for(let k=0;k<4;k++) {
    const withdrawal=Math.min(balance,costs[k]),gap=costs[k]-withdrawal;
    balance-=withdrawal;paid+=withdrawal;shortfall+=gap;
    paidToday+=withdrawal/(1+inflation)**(years+k);shortfallToday+=gap/(1+inflation)**(years+k);
    points.push({age:18+k,year:BASE_YEAR+years+k,balance,initial:0,contributions:0,grant:0,provincialGrant:0,
      growth:0,withdrawal,shortfall:gap,goal:costs[k],todayDollars:balance/(1+inflation)**(years+k)});
    if(k<3) {const before=balance;balance*=1+glideRate(child.mix.rate,-k,input.glide);schoolGrowth+=balance-before;}
  }
  points.push({age:22,year:BASE_YEAR+years+4,balance,initial:0,contributions:0,grant:0,provincialGrant:0,
    growth:0,withdrawal:0,shortfall:0,goal:0,todayDollars:balance/(1+inflation)**(years+4)});
  return { points,needed,neededToday:4*cost,savingsAt18,contributions,grant,provincialGrant,nonRespContributions,
    growth,schoolGrowth,paid,paidToday,shortfall,shortfallToday,funded:needed>0?Math.min(100,paid/needed*100):100,
    surplus:balance,startYear:BASE_YEAR+years };
}
export function solveEducationMonthly(child: Child,input: EducationAssumptions,inflation: number): number|null {
  return minimumPassing(10000,monthly => educationProjection({...child,monthly},input,inflation).shortfall<=.001);
}
export function solveEducationReturn(child: Child,input: EducationAssumptions,inflation: number): number|null {
  const units=minimumPassing(120,unit => educationProjection({...child,mix:{id:"custom",rate:unit/1000}},input,inflation).shortfall<=.001);
  return units===null?null:units/1000;
}
export function educationActions(child:Child,input:EducationAssumptions,inflation:number) {
  const ordinary={...input,catchUp:false};
  const monthly=solveEducationMonthly(child,ordinary,inflation);
  const lumpSum=minimumPassing(2000000,extra => educationProjection({...child,saved:child.saved+extra},input,inflation).shortfall<=.001);
  let low=0,high=child.cost??input.cost;
  for(let k=0;k<45;k++){const mid=(low+high)/2;if(educationProjection({...child,cost:mid},input,inflation).shortfall<=.001)low=mid;else high=mid;}
  return {monthly,lumpSum,annualCost:Math.floor(low)};
}
export function grantOptimizer(child:Child,input:EducationAssumptions,inflation:number) {
  const target=2500/12;
  if(!input.resp || child.monthly>=target) return null;
  const ordinary={...input,catchUp:false};
  const current=educationProjection(child,ordinary,inflation);
  const improved=educationProjection({...child,monthly:target},ordinary,inflation);
  const extra=improved.grant-current.grant;
  return extra>.01?{monthly:target-child.monthly,grant:extra}:null;
}
export function educationScenarios(child:Child,input:EducationAssumptions,inflation:number) {
  return [-.02,0,.02].map(delta=>educationProjection({...child,mix:scenarioMix(child.mix,delta)},input,inflation));
}
export function educationRisk(mix:Mix) {
  if(mix.id==="savings") return "Savings/GIC: check deposit insurance, issuer limits and the maturity date. Inflation can reduce buying power.";
  if(["canadian","us","growth","aggressive"].includes(mix.id)) return "In a severe year this could drop 30–40%.";
  if(mix.id==="balanced")return "In a severe year this could drop 15–20%.";
  if(["income","income-balanced"].includes(mix.id))return "In a severe year this could drop 5–10%.";
  return "A custom return does not tell us the risk. Ask about potential losses in a severe market year.";
}
