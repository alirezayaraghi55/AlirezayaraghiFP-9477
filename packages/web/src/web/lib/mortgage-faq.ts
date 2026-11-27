import { MORTGAGE_RULES as R } from "./finance/mortgage-rules";

/** "Learn more" content for each mortgage calculator: short paragraphs and 3–5 FAQs. */
export type MortgageCalculatorKey =
  | "payment"
  | "affordability"
  | "renewal"
  | "penalty"
  | "closing-costs"
  | "sale-proceeds";
export type FaqLink = { label: string; url: string };
export type Faq = { q: string; a: string; links?: FaqLink[] };
export type LearnMoreContent = { intro: string[]; faqs: Faq[] };

const S = {
  cmhc: { label: "CMHC premiums", url: R.sources.cmhc },
  stress: { label: "OSFI stress test", url: R.sources.stressTest },
  ltt: { label: "Ontario land transfer tax", url: R.sources.ontarioLtt },
  mltt: { label: "Toronto MLTT", url: R.sources.torontoMltt },
  fcac: {
    label: "FCAC: prepayment penalties",
    url: "https://www.canada.ca/en/financial-consumer-agency/services/mortgages/break-mortgage-contract.html",
  },
  renew: {
    label: "FCAC: renewing your mortgage",
    url: "https://www.canada.ca/en/financial-consumer-agency/services/mortgages/renew-mortgage.html",
  },
  fthbRebate: {
    label: "First-time home buyers’ GST/HST rebate",
    url: "https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/gst-hst-businesses/gst-hst-rebates/first-time-home-buyers-gst-hst-rebate.html",
  },
  newHousing: {
    label: "GST/HST new housing rebate",
    url: "https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/gst-hst-businesses/gst-hst-rebates/new-housing-rebate.html",
  },
  ontarioNew: {
    label: "Ontario new home affordability",
    url: "https://www.ontario.ca/page/ontario-new-home-affordability-payment",
  },
};

export const MORTGAGE_FAQ: Record<MortgageCalculatorKey, LearnMoreContent> = {
  payment: {
    intro: [
      "Canadian fixed-rate mortgages compound twice a year, not monthly. This calculator uses that rule, so its payment can differ slightly from US-style calculators.",
      "If you put down less than 20%, the lender needs mortgage default insurance. The premium is added to your mortgage, but the provincial sales tax on it is paid in cash when you close.",
    ],
    faqs: [
      {
        q: "What is the minimum down payment?",
        a: "5% of the first $500,000, plus 10% of the part between $500,000 and $1,499,999. At $1.5 million or more, you need 20% down because insurance isn’t available.",
        links: [S.cmhc],
      },
      {
        q: "When can I get a 30-year amortization?",
        a: "With 20% or more down, most lenders offer 30 years. With less than 20% down, a 30-year insured mortgage is only for first-time buyers or buyers of a newly built home, and it adds 0.20% to the premium.",
        links: [S.cmhc],
      },
      {
        q: "What does accelerated bi-weekly mean?",
        a: "You pay half the monthly payment every two weeks. That’s 26 half-payments a year, or 13 full monthly payments instead of 12. The extra payment goes straight to principal, so you finish years sooner.",
      },
      {
        q: "What is the difference between term and amortization?",
        a: "Amortization is how long it would take to pay off the whole mortgage. The term is how long your current rate and contract last, usually 1 to 10 years. At the end of the term you renew, often at a different rate.",
      },
      {
        q: "Can I make extra payments without a penalty?",
        a: "Most lenders allow a yearly lump sum (often 10% to 20% of the original amount) and a payment increase (often 10% to 100%). Check your mortgage contract for your exact limits.",
      },
    ],
  },
  affordability: {
    intro: [
      "Lenders check two ratios. GDS is your housing costs as a share of gross income; TDS adds your other debts. The limits used here are 39% and 44%.",
      "Lenders test those ratios at the qualifying rate, not your actual rate. The real payment you’d make is shown separately, along with how comfortable it is.",
    ],
    faqs: [
      {
        q: "What is the stress test?",
        a: "You must qualify at the higher of your rate plus 2% or 5.25%. It makes sure you could still afford the payment if rates went up at renewal.",
        links: [S.stress],
      },
      {
        q: "Why is the comfortable price lower than the maximum?",
        a: "The maximum is what a lender might approve. “Comfortable” keeps your actual housing costs at or below 28% of gross income, which leaves more room for saving, childcare and surprises.",
      },
      {
        q: "What counts as monthly debts?",
        a: "Car loans and leases, student loans, lines of credit, support payments and credit cards. If you only know a card balance, lenders usually count 3% of it per month.",
      },
      {
        q: "Why are only half of condo fees counted?",
        a: "Most lenders count 50% of condo fees in GDS and TDS, because part of the fee covers costs like heat or water that would otherwise be separate.",
      },
      {
        q: "Is this a pre-approval?",
        a: "No. A lender also checks your credit, income documents, the property and its own policies. Use this to plan, then talk to a mortgage professional.",
      },
    ],
  },
  renewal: {
    intro: [
      "At renewal you can stay with your lender, negotiate, or switch to another lender. Comparing offers on the same balance and amortization shows the real difference.",
      `Start shopping about ${R.shopDays} days before your term ends. Many lenders will hold a rate for that long.`,
    ],
    faqs: [
      {
        q: "Do I have to pass the stress test again if I switch lenders?",
        a: "Since 21 November 2024, federally regulated lenders don’t have to apply the stress test to an uninsured straight switch, where you move the same balance and amortization to a new lender. Insured mortgages were already exempt. Lenders may still check your credit and income.",
        links: [S.stress],
      },
      {
        q: "What is payment shock?",
        a: "The jump in your payment when you renew at a higher rate. Seeing it early lets you plan: you can choose a longer amortization, make a lump-sum payment before renewal, or adjust your budget.",
      },
      {
        q: "Should I keep my payment the same?",
        a: "If rates have dropped, keeping your old payment pays the mortgage off sooner and saves interest. If rates have risen, keeping the same payment may need a much longer amortization, or may not cover the interest.",
      },
      {
        q: "Fixed or variable at renewal?",
        a: "Fixed gives certainty for the term. Variable moves with the prime rate and may cost less or more. Compare the payment and the interest over the term, and think about how much change you can handle.",
        links: [S.renew],
      },
    ],
  },
  penalty: {
    intro: [
      "Breaking a variable mortgage usually costs 3 months’ interest. Breaking a fixed mortgage costs the greater of 3 months’ interest and the interest rate differential (IRD).",
      "Big banks usually work out the IRD using posted rates minus the discount you got, which often makes the penalty much larger. Monoline lenders typically use their current rate for the remaining term.",
    ],
    faqs: [
      {
        q: "What is the IRD?",
        a: "The interest rate differential covers the interest the lender loses when you leave early. A simple version is balance × (your rate − comparison rate) × months left ÷ 12.",
        links: [S.fcac],
      },
      {
        q: "Why is the big-bank penalty so high?",
        a: "The bank takes today’s posted rate for the term closest to your time left and subtracts the discount you got when you signed. That comparison rate is often low, so the gap — and the penalty — is larger.",
      },
      {
        q: "Is the penalty here exact?",
        a: "No. Lenders have their own formulas, rounding and fees. Ask your lender for a written payout statement before you decide.",
      },
      {
        q: "Can I avoid the penalty?",
        a: "Sometimes. You may be able to port the mortgage to a new home, blend your rate with a new one, or use your prepayment allowance first to shrink the balance the penalty is based on.",
      },
    ],
  },
  "closing-costs": {
    intro: [
      "Closing costs are everything you pay on closing day on top of your down payment. Land transfer tax is usually the biggest item in Ontario, and Toronto buyers pay a second, municipal tax.",
      "Plan for 1.5% to 4% of the price on top of your down payment, depending on location and whether you’re a first-time buyer.",
    ],
    faqs: [
      {
        q: "Who gets the land transfer tax rebates?",
        a: "First-time buyers who have never owned a home anywhere, and whose spouse has not owned a home while being their spouse. Ontario refunds up to $4,000 and Toronto rebates up to $4,475.",
        links: [S.ltt, S.mltt],
      },
      {
        q: "Are there HST rebates on a new build?",
        a: "Possibly, but they aren’t calculated here because eligibility depends on details only your builder and lawyer can confirm. Federally, the first-time home buyers’ GST/HST rebate can cover the full 5% federal part of the HST, up to $50,000, on a new home up to $1 million, with a reduced amount up to $1.5 million. Ontario has also announced removing its 8% portion for eligible buyers of new homes up to $1 million. The regular new housing rebates may apply if you don’t qualify. Many builders include rebates in the price, so ask how yours is handled.",
        links: [S.fthbRebate, S.newHousing, S.ontarioNew],
      },
      {
        q: "What are adjustments?",
        a: "If the seller prepaid property tax or utilities past your closing date, you pay them back. The default estimate here is one month of property tax at 1% of the price per year.",
      },
      {
        q: "What are builder adjustments?",
        a: "New builds often add charges on closing: Tarion enrolment, utility hook-ups, development levies and more. They can add thousands, so ask your builder for the list in your agreement.",
      },
    ],
  },
  "sale-proceeds": {
    intro: [
      "Your cash in hand is the sale price minus your mortgage payout, any penalty for breaking early, commission with HST, legal fees and selling costs.",
      "If you’re buying again, you may be able to port your mortgage instead of breaking it, which can avoid the penalty.",
    ],
    faqs: [
      {
        q: "How much is real estate commission?",
        a: "It’s negotiable. Many Ontario sales total 4% to 5% of the price, split between both agents, plus 13% HST on the commission. Enter your own rate.",
      },
      {
        q: "Do I pay a penalty when I sell?",
        a: "Only if you break your mortgage before the term ends and don’t port it. Use the penalty calculator for an estimate, then ask your lender for a payout statement.",
      },
      {
        q: "Do I pay tax on the profit?",
        a: "Usually not on your principal residence, but you must report the sale on your tax return. Investment or rental properties can owe capital gains tax. Ask a tax professional.",
      },
      {
        q: "What else should I budget for?",
        a: "Moving, staging and small repairs, and any overlap if you buy before you sell. A bridge loan can cover a short gap between closing dates.",
      },
    ],
  },
};
