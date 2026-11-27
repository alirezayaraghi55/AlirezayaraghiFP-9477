import { GraduationCap, HeartHandshake, House, PiggyBank, Sunset, type LucideIcon } from "lucide-react";

type FactSheet = {
  id: string;
  title: string;
  name: string;
  description: string;
  pages: number;
  filename: string;
  icon: LucideIcon;
  summary: readonly string[];
  tool?: { href: string; label: string };
  source?: { href: string; label: string };
};

export const FACT_SHEETS: readonly FactSheet[] = [
  {
    id: "tfsa",
    title: "TFSA",
    name: "Tax-Free Savings Account",
    description: "Grow savings tax-free and withdraw any time.",
    pages: 2,
    filename: "TFSA_Fact_Sheet.pdf",
    icon: PiggyBank,
    tool: { href: "/tools/investment-growth", label: "Try the Investment Growth Calculator" },
    summary: [
      "Savings grow tax-free, and withdrawals are tax-free.",
      "The 2026 annual TFSA dollar limit is $7,000. Room generally builds in years you’re a Canadian resident and at least 18.",
      "Any amount you withdraw is added back to your contribution room the following January 1.",
    ],
  },
  {
    id: "rrsp",
    title: "RRSP & RRIF",
    name: "Registered Retirement Savings Plan",
    description: "Get a tax refund now and save for retirement.",
    pages: 3,
    filename: "RRSP_Fact_Sheet.pdf",
    icon: Sunset,
    tool: { href: "/tools/retirement", label: "Try the Retirement Planner" },
    summary: [
      "Eligible RRSP contributions can lower your taxable income. Withdrawals are generally taxable.",
      "New RRSP room is generally based on 18% of last year’s earned income, up to $33,810 in 2026, subject to adjustments.",
      "Your RRSP matures by the end of the year you turn 71. If you convert it to a RRIF, minimum withdrawals begin the following year.",
    ],
  },
  {
    id: "fhsa",
    title: "FHSA",
    name: "First Home Savings Account",
    description: "Save for your first home with a tax refund and tax-free withdrawal.",
    pages: 2,
    filename: "FHSA_Fact_Sheet.pdf",
    icon: House,
    tool: { href: "/tools/mortgage", label: "Try the Mortgage Calculators" },
    summary: [
      "Eligible first-time buyers can generally deduct contributions and withdraw tax-free for a qualifying home purchase.",
      "Room starts when you open your first FHSA: $8,000 in the first year, with a $40,000 lifetime limit.",
      "If you don’t buy a home, a qualifying direct transfer to an RRSP or RRIF can usually defer tax.",
    ],
  },
  {
    id: "resp",
    title: "RESP",
    name: "Registered Education Savings Plan",
    description: "Get free government grants for your child's education.",
    pages: 3,
    filename: "RESP_Fact_Sheet.pdf",
    icon: GraduationCap,
    tool: { href: "/tools/education", label: "Try the Education Fund Planner" },
    summary: [
      "Save for a child’s post-secondary education. Contributions have a $50,000 lifetime limit per beneficiary.",
      "The Canada Education Savings Grant can add up to $7,200 per eligible child.",
      "The Canada Learning Bond can add up to $2,000 per eligible child without a contribution.",
      "Your contributions can come out tax-free. Grants and earnings paid as educational assistance are taxable to the student.",
    ],
    source: {
      href: "https://www.canada.ca/en/employment-social-development/services/student-financial-aid/education-savings/resp/resp-promoters/bulletin/notice-2026-1138.html",
      label: "Current Canada Learning Bond thresholds",
    },
  },
  {
    id: "rdsp",
    title: "RDSP",
    name: "Registered Disability Savings Plan",
    description: "Up to $90,000 in government grants and bonds for people with a disability.",
    pages: 3,
    filename: "RDSP_Fact_Sheet.pdf",
    icon: HeartHandshake,
    summary: [
      "The RDSP helps people approved for the Disability Tax Credit save for the long term.",
      "Eligible beneficiaries can receive up to $70,000 in grants and $20,000 in bonds over their lifetime. Bonds don’t require contributions.",
      "Early withdrawals may require you to repay recent grants and bonds.",
    ],
  },
];

export const FACT_SHEET_DIRECTORY = "/fact-sheets";
export const FACT_SHEET_BUNDLE = "AY_Registered_Accounts_Fact_Sheets.pdf";
export const FACT_SHEET_TOTAL = FACT_SHEETS.reduce((total, sheet) => total + sheet.pages, 0);
