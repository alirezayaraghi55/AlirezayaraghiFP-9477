/** Planning assumptions; verify eligibility with the RESP provider. */
export const EDUCATION_RULES = {
  lastUpdated: "2026-11-22",
  schoolYears: 4,
  startAge: 18,
  inflation: 0.03,
  glideTarget: 0.035,
  glideYears: 5,
  cesg: { rate: 0.2, annual: 500, catchUpAnnual: 1000, lifetime: 7200, roomStart: 2007 },
  respLifetimeContributions: 50000,
  bc: { amount: 1200, minAge: 6, maxAgeExclusive: 9 },
  qesi: { rate: 0.1, annual: 250, lifetime: 3600 },
  costs: { collegeHome: 12000, universityHome: 18000, universityAway: 28000 },
} as const;
export const EDUCATION_SOURCES = [
  { label: "Canada Education Savings Grant", url: "https://www.canada.ca/en/services/benefits/education/education-savings/estimating-amounts.html" },
  { label: "BC education savings grant", url: "https://www2.gov.bc.ca/gov/content/education-training/k-12/support/scholarships/bc-training-and-education-savings-grant" },
  { label: "Quebec education savings incentive", url: "https://www.revenuquebec.ca/en/citizens/tax-credits/quebec-education-savings-incentive/determining-the-qesi-amount/" },
];
