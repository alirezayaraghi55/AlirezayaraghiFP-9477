/**
 * Every Canadian mortgage rule the calculators use, in one place.
 * To update a rule, change the value here and the `lastUpdated` date.
 * `mortgage.test.ts` flags any acceptance figure that changes as a result.
 */
export type Bracket = { upTo: number; rate: number };

export const MORTGAGE_RULES = {
  lastUpdated: "2026-11-22",
  lastUpdatedLabel: "22 Nov 2026",

  /** OSFI minimum qualifying rate (stress test) for uninsured and insured borrowers. */
  stressTest: { buffer: 0.02, floor: 0.0525 },
  /** Debt-service limits used by CMHC and most lenders. */
  gdsLimit: 0.39,
  tdsLimit: 0.44,
  /** Payment at or below this share of gross income is shown as "Comfortable". */
  comfortLimit: 0.28,
  /** Share of condo fees counted in GDS/TDS. */
  condoShare: 0.5,
  /** Monthly payment assumed on a credit card balance. */
  cardPaymentRate: 0.03,
  /** Default property tax estimate, as a share of the price per year. */
  propertyTaxRate: 0.01,
  heatDefault: 150,

  /** CMHC premium by loan-to-value band (LTV is the upper edge of the band). */
  cmhcBands: [
    { maxLtv: 0.8, rate: 0 },
    { maxLtv: 0.85, rate: 0.028 },
    { maxLtv: 0.9, rate: 0.031 },
    { maxLtv: 0.95, rate: 0.04 },
  ],
  /** Added to the premium rate when the amortization is longer than 25 years. */
  longAmortSurcharge: 0.002,
  /** Insured mortgages are not available at or above this price. */
  insuredPriceCap: 1_500_000,
  /** Minimum down payment tiers below the insured cap. */
  minDown: { firstTier: 500_000, firstRate: 0.05, secondRate: 0.1, uninsuredRate: 0.2 },
  /** Provincial sales tax on the CMHC premium. Due in cash at closing; cannot be added to the mortgage. */
  premiumTax: { ON: 0.08, QC: 0.09, SK: 0.06, other: 0 } as Record<string, number>,

  /** Ontario land transfer tax, 1–2 single-family residences. */
  ontarioLtt: [
    { upTo: 55_000, rate: 0.005 },
    { upTo: 250_000, rate: 0.01 },
    { upTo: 400_000, rate: 0.015 },
    { upTo: 2_000_000, rate: 0.02 },
    { upTo: Infinity, rate: 0.025 },
  ] as Bracket[],
  ontarioFirstTimeRefund: 4_000,
  /** City of Toronto municipal land transfer tax, 1–2 single-family residences, from 1 April 2026. */
  torontoMltt: [
    { upTo: 55_000, rate: 0.005 },
    { upTo: 250_000, rate: 0.01 },
    { upTo: 400_000, rate: 0.015 },
    { upTo: 2_000_000, rate: 0.02 },
    { upTo: 3_000_000, rate: 0.025 },
    { upTo: 4_000_000, rate: 0.044 },
    { upTo: 5_000_000, rate: 0.0545 },
    { upTo: 10_000_000, rate: 0.065 },
    { upTo: 20_000_000, rate: 0.0755 },
    { upTo: Infinity, rate: 0.086 },
  ] as Bracket[],
  torontoFirstTimeRebate: 4_475,

  /** Closing cost defaults (editable on the page). */
  closingFees: { legal: 2_000, title: 300, inspection: 500, appraisal: 400, moving: 2_000 },
  /** Home sale defaults (editable on the page). */
  sale: { commission: 0.05, hst: 0.13, legal: 1_500, staging: 0, moving: 2_000 },

  /** Scenario tiles: "Better / Typical / Tough". */
  scenarios: {
    paymentRenewal: { better: -0.01, tough: 0.02 },
    affordabilityRate: { better: -0.005, tough: 0.01 },
    salePrice: { better: 0.05, tough: -0.05 },
  },
  /** Penalty calculator: term lengths lenders post rates for. */
  postedTerms: [1, 2, 3, 4, 5, 7, 10],
  /** Start shopping this many days before maturity. */
  shopDays: 120,

  sources: {
    stressTest:
      "https://www.osfi-bsif.gc.ca/en/supervision/financial-institutions/banks/minimum-qualifying-rate-uninsured-mortgages",
    cmhc: "https://www.cmhc-schl.gc.ca/professionals/project-funding-and-mortgage-financing/mortgage-loan-insurance/mortgage-loan-insurance-homeownership-programs/premium-information-for-homeowner-and-small-rental-loans",
    ontarioLtt: "https://www.ontario.ca/document/land-transfer-tax",
    torontoMltt:
      "https://www.toronto.ca/services-payments/property-taxes-utilities/municipal-land-transfer-tax-mltt/municipal-land-transfer-tax-mltt-rates-and-fees/",
  },
} as const;

/** Minimum qualifying rate: the greater of contract + buffer and the floor. */
export const qualifyingRate = (contract: number) =>
  Math.max(contract + MORTGAGE_RULES.stressTest.buffer, MORTGAGE_RULES.stressTest.floor);
