import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "wouter";
import {
  Banknote,
  Calculator,
  ChevronDown,
  Lightbulb,
  Link2,
  PiggyBank,
  Receipt,
  RefreshCw,
  RotateCcw,
  Scale,
  TrendingDown,
  TrendingUp,
  Minus,
  type LucideIcon,
} from "lucide-react";
import { ToolsLayout, SeeResults } from "../layout";
import { InfoPopover } from "../controls";
import { LeadForm, type LeadPdf } from "../lead-form";
import { useCreateMortgageLead } from "../../../queries/mortgage-leads";
import { MORTGAGE_NOTICE_VERSION } from "../../../../api/services/mortgage-lead-notice";
import type { MortgageSummary } from "../../../../api/services/mortgage-leads";
import { MORTGAGE_RULES as R } from "../../../lib/finance/mortgage-rules";
import { MORTGAGE_FAQ, type MortgageCalculatorKey } from "../../../lib/mortgage-faq";
import "./mortgage.css";

export const MORTGAGE_DISCLAIMER =
  "For illustration only. Not a mortgage approval or financial advice. Rates and rules can change.";

export type CalculatorMeta = {
  key: MortgageCalculatorKey;
  name: string;
  full: string;
  path: string;
  icon: LucideIcon;
  description: string;
};

export const MORTGAGE_CALCULATORS: CalculatorMeta[] = [
  {
    key: "payment",
    name: "Payment",
    full: "Mortgage Payment Calculator",
    path: "/tools/mortgage/payment",
    icon: Calculator,
    description:
      "See your mortgage payment at any frequency, the CMHC premium, the interest you’ll pay and how extra payments shorten your mortgage.",
  },
  {
    key: "affordability",
    name: "Affordability",
    full: "Mortgage Affordability Calculator",
    path: "/tools/mortgage/affordability",
    icon: PiggyBank,
    description:
      "Find the highest home price you could qualify for under the stress test, and the price that keeps your payment comfortable.",
  },
  {
    key: "renewal",
    name: "Renewal",
    full: "Mortgage Renewal Calculator",
    path: "/tools/mortgage/renewal",
    icon: RefreshCw,
    description:
      "Compare up to three renewal offers and see how much your payment could change when your term ends.",
  },
  {
    key: "penalty",
    name: "Penalty",
    full: "Mortgage Penalty Calculator",
    path: "/tools/mortgage/penalty",
    icon: Scale,
    description:
      "Estimate the penalty to break your mortgage early and whether a lower rate would save enough to cover it.",
  },
  {
    key: "closing-costs",
    name: "Closing costs",
    full: "Closing Costs Calculator",
    path: "/tools/mortgage/closing-costs",
    icon: Receipt,
    description:
      "Add up the cash you need on closing day: down payment, land transfer tax, premium tax, legal fees and more.",
  },
  {
    key: "sale-proceeds",
    name: "Sale proceeds",
    full: "Home Sale Proceeds Calculator",
    path: "/tools/mortgage/sale-proceeds",
    icon: Banknote,
    description:
      "See how much cash you’d walk away with after selling: mortgage payout, penalty, commission, HST and other costs.",
  },
];

const metaFor = (key: MortgageCalculatorKey) => MORTGAGE_CALCULATORS.find((c) => c.key === key) ?? MORTGAGE_CALCULATORS[0];

function RulesBadge() {
  return (
    <div className="inflation-badge m-rules-badge">
      <div className="inflation-badge-values">
        <span>Rules last updated {R.lastUpdatedLabel}</span>
        <span className="inflation-source">Stress test · CMHC · land transfer tax</span>
      </div>
      <InfoPopover
        text={`The stress test, CMHC premiums, minimum down payments, land transfer tax brackets and rebates used here were checked against official sources on ${R.lastUpdatedLabel}. Lenders and governments can change them at any time.`}
        label="About the mortgage rules date"
      />
    </div>
  );
}

function SourcesAside() {
  return (
    <>
      <p>
        {MORTGAGE_DISCLAIMER} Results are estimates from the numbers you enter. Your lender will confirm your
        actual rate, payment, premium and penalty. Rules last updated {R.lastUpdatedLabel}.
      </p>
      <p>
        Official sources:{" "}
        <a href={R.sources.stressTest} target="_blank" rel="noreferrer">
          OSFI stress test
        </a>{" "}
        ·{" "}
        <a href={R.sources.cmhc} target="_blank" rel="noreferrer">
          CMHC premiums
        </a>{" "}
        ·{" "}
        <a href={R.sources.ontarioLtt} target="_blank" rel="noreferrer">
          Ontario land transfer tax
        </a>{" "}
        ·{" "}
        <a href={R.sources.torontoMltt} target="_blank" rel="noreferrer">
          Toronto MLTT
        </a>
        .
      </p>
    </>
  );
}

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    area.remove();
    return ok;
  }
}

function MortgageTabs({ active }: { active: MortgageCalculatorKey }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const nav = ref.current;
    const current = nav?.querySelector<HTMLElement>("[aria-current='page']");
    if (nav && current && nav.scrollWidth > nav.clientWidth)
      nav.scrollLeft = current.offsetLeft - (nav.clientWidth - current.offsetWidth) / 2;
  }, [active]);
  return (
    <nav ref={ref} className="mortgage-tabs" aria-label="Mortgage calculators">
      {MORTGAGE_CALCULATORS.map((c) => (
        <Link
          key={c.key}
          href={c.path}
          className={c.key === active ? "active" : ""}
          aria-current={c.key === active ? "page" : undefined}
        >
          <c.icon size={16} aria-hidden="true" />
          <span>{c.name}</span>
        </Link>
      ))}
    </nav>
  );
}

/** Page frame shared by all six mortgage calculators. */
export function MortgageShell({
  calc,
  onReset,
  shareUrl,
  inputs,
  results,
  summary,
  pdf,
}: {
  calc: MortgageCalculatorKey;
  onReset: () => void;
  shareUrl: () => string;
  inputs: ReactNode;
  results: ReactNode;
  summary: MortgageSummary;
  pdf: LeadPdf;
}) {
  const meta = metaFor(calc);
  const [status, setStatus] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const announce = (text: string) => {
    setStatus(text);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setStatus(""), 4000);
  };
  return (
    <ToolsLayout
      title="Mortgage Calculators"
      documentTitle={meta.full}
      subtitle="Six plain-English calculators for buying, renewing, breaking and selling — using Canada’s current mortgage rules."
      description={`${meta.full}. ${meta.description} Free and educational, by Ali-Reza Yaraghi.`}
      badge={<RulesBadge />}
      bottomNote={MORTGAGE_DISCLAIMER}
      disclaimer={<SourcesAside />}
    >
      <MortgageTabs active={calc} />
      <div className="m-toolbar">
        <div className="m-toolbar-text">
          <h2>{meta.full}</h2>
          <p>{meta.description}</p>
        </div>
        <div className="m-toolbar-actions">
          <button
            type="button"
            className="tool-button secondary"
            onClick={() => {
              onReset();
              announce("Inputs reset to the defaults.");
            }}
          >
            <RotateCcw size={17} aria-hidden="true" /> Reset
          </button>
          <button
            type="button"
            className="tool-button"
            onClick={async () => {
              const ok = await copyText(shareUrl());
              announce(ok ? "Link copied" : "Couldn’t copy. Copy the address from your browser bar instead.");
            }}
          >
            <Link2 size={17} aria-hidden="true" /> Copy link to these results
          </button>
          <output className="m-toolbar-status" aria-live="polite">
            {status}
          </output>
        </div>
      </div>
      <div className="calculator-layout m-layout">
        <aside className="tool-card inputs-card m-inputs" aria-label={`${meta.name} inputs`}>
          {inputs}
        </aside>
        <section id="tool-results" className="calculator-results m-results" aria-label={`${meta.name} results`}>
          {results}
        </section>
      </div>
      <SeeResults />
      <LearnMore calc={calc} />
      <MortgageLead summary={summary} pdf={pdf} />
    </ToolsLayout>
  );
}

/** A result card: heading, then one plain sentence, then the detail. */
export function ResultCard({
  heading,
  sentence,
  children,
  hero = false,
  className = "",
  tone,
}: {
  heading: string;
  sentence: ReactNode;
  children?: ReactNode;
  hero?: boolean;
  className?: string;
  tone?: "good" | "warn" | "bad";
}) {
  return (
    <section
      className={`tool-card m-card${hero ? " m-hero" : ""}${tone ? ` tone-${tone}` : ""} ${className}`.trim()}
      data-pdf
    >
      <h3>{heading}</h3>
      <p className="m-sentence">{sentence}</p>
      {children}
    </section>
  );
}

export type StatItem = { label: string; value: string; sub?: string; help?: string; strong?: boolean };

/** Label / value pairs inside a result card. */
export function StatGrid({ items, columns }: { items: StatItem[]; columns?: number }) {
  return (
    <dl className="m-stats" style={columns ? { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` } : undefined}>
      {items.map((item) => (
        <div key={item.label} className={item.strong ? "strong" : undefined}>
          <dt>
            {item.label}
            {item.help && <InfoPopover text={item.help} label={`About ${item.label}`} />}
          </dt>
          <dd>
            {item.value}
            {item.sub && <small>{item.sub}</small>}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export type Tile = { kind: "better" | "typical" | "tough"; label: string; value: string; sub: string };
const TILE_ICON = { better: TrendingDown, typical: Minus, tough: TrendingUp };
const TILE_NAME = { better: "Better", typical: "Typical", tough: "Tough" };

/** Better / Typical / Tough scenario tiles. */
export function ScenarioTiles({
  heading,
  sentence,
  tiles,
  upIsGood = false,
}: {
  heading: string;
  sentence: ReactNode;
  tiles: Tile[];
  /** Icons follow the number: up arrow on the tile whose value is higher. */
  upIsGood?: boolean;
}) {
  return (
    <ResultCard heading={heading} sentence={sentence} className="m-scenarios">
      <ul className="m-tiles">
        {tiles.map((tile) => {
          const Icon =
            tile.kind === "typical" ? Minus : upIsGood ? (tile.kind === "better" ? TrendingUp : TrendingDown) : TILE_ICON[tile.kind];
          return (
            <li key={tile.kind} className={`m-tile ${tile.kind}`}>
              <span className="m-tile-kind">
                <Icon size={16} aria-hidden="true" /> {TILE_NAME[tile.kind]}
              </span>
              <span className="m-tile-label">{tile.label}</span>
              <strong>{tile.value}</strong>
              <small>{tile.sub}</small>
            </li>
          );
        })}
      </ul>
    </ResultCard>
  );
}

/** Short tip callout. */
export function Tip({ title, children }: { title: string; children: ReactNode }) {
  return (
    <aside className="m-tip" data-pdf-skip>
      <span className="tool-icon" aria-hidden="true">
        <Lightbulb size={18} />
      </span>
      <div>
        <h3>{title}</h3>
        <div className="m-tip-body">{children}</div>
      </div>
    </aside>
  );
}

export function LearnMore({ calc }: { calc: MortgageCalculatorKey }) {
  const content = MORTGAGE_FAQ[calc];
  return (
    <details className="tool-card how-calculate m-learn">
      <summary>
        Learn more: how this works and common questions
        <ChevronDown size={18} aria-hidden="true" />
      </summary>
      <div className="m-learn-body">
        {content.intro.map((p) => (
          <p key={p}>{p}</p>
        ))}
        <h3>Frequently asked questions</h3>
        <div className="m-faqs">
          {content.faqs.map((faq) => (
            <details key={faq.q} className="m-faq">
              <summary>
                <span>{faq.q}</span>
                <ChevronDown size={18} aria-hidden="true" />
              </summary>
              <p>{faq.a}</p>
              {faq.links && faq.links.length > 0 && (
                <p className="m-faq-links">
                  {faq.links.map((link, i) => (
                    <span key={link.url}>
                      {i > 0 && " · "}
                      <a href={link.url} target="_blank" rel="noreferrer">
                        {link.label}
                      </a>
                    </span>
                  ))}
                </p>
              )}
            </details>
          ))}
        </div>
      </div>
    </details>
  );
}

/** "Get this as a PDF" and "Book a free mortgage review with Ali". */
export function MortgageLead({ summary, pdf }: { summary: MortgageSummary; pdf: LeadPdf }) {
  const mutation = useCreateMortgageLead();
  return (
    <LeadForm
      title="Get this as a PDF"
      intro="Enter your name and email to download these results as a PDF. Ali will receive your request so he can answer any questions about them."
      privacy="Privacy: we save your name, email and a few key numbers from this calculator (for example the price and payment) so Ali can follow up about these results. Downloading does not sign you up for marketing. Inputs stay in the page link. The latest penalty estimate is kept for this tab only so you can use it in Sale Proceeds."
      disclaimer={MORTGAGE_DISCLAIMER}
      doneText="Saved. Your PDF has downloaded. Ali has your request and will only follow up about these results."
      reviewLabel="Book a free mortgage review with Ali"
      save={(fields) => mutation.mutateAsync({ ...fields, noticeVersion: MORTGAGE_NOTICE_VERSION, summary })}
      pdf={{ ...pdf, disclaimer: MORTGAGE_DISCLAIMER, beforeLabel: "" }}
    />
  );
}
