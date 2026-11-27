import "./tools.css";
import "./premium.css";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import * as Dialog from "@radix-ui/react-dialog";
import * as Checkbox from "@radix-ui/react-checkbox";
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Menu,
  ShieldCheck,
  X,
  TrendingUp,
  Sunset,
  GraduationCap,
  House,
} from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { writeStored } from "../../hooks/useToolsState";
import { BEFORE_LABEL, DISCLAIMER } from "../../lib/constants";
import { InflationBadge } from "./controls";
export const toolLinks = [
  { path: "/tools/investment-growth", name: "Investment Growth", icon: TrendingUp },
  { path: "/tools/retirement", name: "Retirement Planner", icon: Sunset },
  { path: "/tools/education", name: "Education Fund Planner", icon: GraduationCap },
  { path: "/tools/mortgage", name: "Mortgage Calculators", icon: House },
];
/** True when the current location is the tool's page or one of its sub-pages. */
export const isToolActive = (location: string, path: string) =>
  location === path || location.startsWith(`${path}/`);
export function ToolsHeader() {
  const [location] = useLocation();
  const current = location.replace(/\/$/, "") === "/resources" ? "resources" : "tools";
  const [open, setOpen] = useState(false);
  const nav = [
    ["about", "About"],
    ["experience", "Experience"],
    ["skills", "Skills"],
    ["highlights", "Highlights"],
    ["tools", "Tools & Calculators"],
    ["resources", "Resources"],
    ["contact", "Contact"],
  ];
  return (
    <header className="site-header">
      <div className="nav-inner container">
        <a href="/#home" className="brand" aria-label="AY. Ali-Reza Yaraghi Financial Planner home">
          <span className="monogram">
            AY<span>.</span>
          </span>
          <span className="brand-name">
            ALI-REZA YARAGHI<span>FINANCIAL PLANNER</span>
          </span>
        </a>
        <button
          className="menu-toggle"
          aria-label={open ? "Close navigation" : "Open navigation"}
          aria-expanded={open}
          aria-controls="navigation"
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
        <nav
          id="navigation"
          className={open ? "nav-links open" : "nav-links"}
          aria-label="Main navigation"
        >
          {nav.map(([id, label]) => (
            <a
              href={id === "tools" || id === "resources" ? `/${id}` : `/#${id}`}
              key={id}
              aria-current={id === current ? "page" : undefined}
              className={`${id === current ? "active" : ""} ${id === "contact" ? "nav-contact" : ""}`}
              onClick={() => setOpen(false)}
            >
              {id === "contact" ? "Let’s Connect" : label}
              {id === "contact" && <ArrowUpRight size={15} />}
            </a>
          ))}
        </nav>
      </div>
    </header>
  );
}
export function ToolsFooter() {
  return (
    <footer>
      <div className="container footer-inner">
        <a className="footer-brand" href="/#home">
          Ali-Reza Yaraghi<span>Financial Planner · PFP · QAFP · MBA</span>
        </a>
        <p>
          © {new Date().getFullYear()} Ali-Reza Yaraghi
          <br />
          Personal professional profile.
        </p>
        <a className="back-top" href="#tools-top">
          Back to top <ArrowUpRight size={16} />
        </a>
      </div>
    </footer>
  );
}
export function ToolTrustChips({ first, second }: { first: string; second: string }) {
  return (
    <div className="tools-trust-chips">
      <span><Check size={14} aria-hidden="true" /> {first}</span>
      <span>{second}</span>
      <span><ShieldCheck size={14} aria-hidden="true" /> Educational only</span>
    </div>
  );
}

export function ToolsHero({ title, subtitle, eyebrow, calculator = false, badge, chips }: {
  title: string;
  subtitle: string;
  eyebrow: string;
  calculator?: boolean;
  badge?: ReactNode;
  chips?: ReactNode;
}) {
  return (
    <div className="tools-hero-band">
      <div className="tools-container tools-hero-inner">
        {calculator && (
          <Link href="/tools" className="all-tools">
            <ArrowLeft size={15} aria-hidden="true" /> All tools
          </Link>
        )}
        <div className="tools-page-heading">
          <div>
            <span className="tools-kicker">{eyebrow}</span>
            <h1>{title}</h1>
            <p>{subtitle}</p>
          </div>
          {badge}
        </div>
        {chips}
      </div>
    </div>
  );
}

function hasAcknowledged() {
  try {
    const time = Number(localStorage.getItem("ali-tools-ack"));
    return (
      Number.isFinite(time) &&
      time > 0 &&
      time <= Date.now() &&
      Date.now() - time < 30 * 24 * 60 * 60 * 1000
    );
  } catch {
    return false;
  }
}
export function ToolsLayout({
  title,
  subtitle,
  children,
  calculator = true,
  badge,
  bottomNote,
  disclaimer,
  description,
  documentTitle,
}: {
  title: string;
  /** Browser tab title when it should differ from the page heading. */
  documentTitle?: string;
  subtitle: string;
  children: ReactNode;
  calculator?: boolean;
  /** Replaces the headline-inflation badge when a calculator uses its own assumption. */
  badge?: ReactNode;
  /** Replaces the default "educational purposes / before tax" note under the tool. */
  bottomNote?: ReactNode;
  /** Replaces the default disclaimer and official-source links. */
  disclaimer?: ReactNode;
  /** Replaces the default meta description. */
  description?: string;
}) {
  const [location, navigate] = useLocation();
  const [accepted, setAccepted] = useState(hasAcknowledged);
  const [checked, setChecked] = useState(false);
  const checkboxRef = useRef<HTMLButtonElement>(null);
  const tabsRef = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const tabs = tabsRef.current;
      const active = tabs?.querySelector<HTMLElement>("a.active");
      if (tabs && active && tabs.scrollWidth > tabs.clientWidth)
        tabs.scrollLeft = active.offsetLeft - (tabs.clientWidth - active.offsetWidth) / 2;
    });
    return () => cancelAnimationFrame(frame);
  }, [location]);
  useEffect(() => {
    const oldTitle = document.title;
    document.title = `${documentTitle ?? title} | Ali-Reza Yaraghi`;
    const meta = document.querySelector('meta[name="description"]');
    const oldDescription = meta?.getAttribute("content") ?? "";
    meta?.setAttribute(
      "content",
      description ??
        `${title}. Educational financial planning tools by Ali-Reza Yaraghi. Projections are estimates, not financial advice.`,
    );
    window.scrollTo({ top: 0, behavior: "instant" });
    if (calculator) writeStored("ali-last-tool", location);
    return () => {
      document.title = oldTitle;
      meta?.setAttribute("content", oldDescription);
    };
  }, [title, documentTitle, location, calculator, description]);
  return (
    <>
      <a className="skip-link" href="#tools-main">
        Skip to content
      </a>
      <ToolsHeader />
      <main
        id="tools-main"
        className={`tools-page ${calculator ? "tools-calculator" : "tools-landing"}`}
      >
        <div className="tools-shell" id="tools-top">
          <Dialog.Root open={!accepted}>
            <Dialog.Portal>
              <Dialog.Overlay className="tools-overlay" />
              <Dialog.Content
                className="tools-dialog"
                aria-describedby="ack-description"
                onOpenAutoFocus={(event) => {
                  event.preventDefault();
                  checkboxRef.current?.focus();
                }}
                onEscapeKeyDown={(event) => {
                  event.preventDefault();
                  navigate("/");
                }}
                onPointerDownOutside={(e) => e.preventDefault()}
                onInteractOutside={(e) => e.preventDefault()}
              >
                <div className="ack-icon">
                  <ShieldCheck size={25} />
                </div>
                <Dialog.Title>Before you begin</Dialog.Title>
                <Dialog.Description id="ack-description" asChild>
                  <div>
                    <p>
                      These tools are provided for general educational and illustrative purposes
                      only. Results are estimates based on the information you enter and on
                      assumptions about investment returns, inflation and government benefits. All
                      amounts are estimates and are not guaranteed.
                    </p>
                    <p>
                      This tool does not provide financial, investment or legal advice, and using it
                      does not create an advisor–client relationship. Please speak with a qualified
                      professional before making any financial decisions.
                    </p>
                  </div>
                </Dialog.Description>
                <div className="toggle-row">
                  <Checkbox.Root
                    ref={checkboxRef}
                    id="educational-ack"
                    className="tools-checkbox"
                    checked={checked}
                    onCheckedChange={(v) => setChecked(v === true)}
                    aria-label="Educational acknowledgement"
                  >
                    <Checkbox.Indicator>
                      <Check size={14} />
                    </Checkbox.Indicator>
                  </Checkbox.Root>
                  <label htmlFor="educational-ack">
                    I understand and agree that these tools are for educational purposes only.
                  </label>
                </div>
                <div className="ack-actions">
                  <button
                    className="tool-button"
                    disabled={!checked}
                    onClick={() => {
                      try {
                        localStorage.setItem("ali-tools-ack", String(Date.now()));
                      } catch {
                        /* Remember only for this visit. */
                      }
                      setAccepted(true);
                    }}
                  >
                    Continue to tools
                  </button>
                  <Link href="/" className="tools-muted-link">
                    Go back
                  </Link>
                </div>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
          <ToolsHero
            title={title}
            subtitle={subtitle}
            eyebrow={`TOOLS & CALCULATORS / ${calculator ? "EXPLORE YOUR PLAN" : "START WITH A QUESTION"}`}
            calculator={calculator}
            badge={calculator ? (badge ?? <InflationBadge />) : undefined}
            chips={!calculator && <ToolTrustChips first="Free to use" second="Updated with Bank of Canada inflation" />}
          />
          <div className="tools-container tools-body">
            {calculator && (
              <nav ref={tabsRef} className="calculator-tabs" aria-label="Calculator navigation">
                {toolLinks.map((tool) => (
                  <Link
                    href={tool.path}
                    className={isToolActive(location, tool.path) ? "active" : ""}
                    aria-current={isToolActive(location, tool.path) ? "page" : undefined}
                    key={tool.path}
                  >
                    {isToolActive(location, tool.path) && (
                      <motion.span
                        className="active-tab-bg"
                        layoutId="tools-active-tab"
                        transition={{ duration: reduced ? 0 : 0.3 }}
                      />
                    )}
                    <tool.icon size={17} />
                    <span>{tool.name}</span>
                  </Link>
                ))}
              </nav>
            )}
            {accepted ? (
              <motion.div
                initial={reduced ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                className="tools-content"
              >
                {children}
              </motion.div>
            ) : (
              <div className="tool-card gate-placeholder" aria-hidden="true">
                Please review the educational acknowledgement to begin.
              </div>
            )}
            <p className="tools-bottom-note">
              {bottomNote ?? <>For educational purposes only. Not financial advice. {BEFORE_LABEL}</>}
            </p>
            {disclaimer ? (
              <aside className="tools-disclaimer">{disclaimer}</aside>
            ) : (
            <aside className="tools-disclaimer">
              {DISCLAIMER}
              <p>
                Official sources:{" "}
                <a
                  href="https://www.bankofcanada.ca/rates/price-indexes/cpi/"
                  target="_blank"
                  rel="noreferrer"
                >
                  CPI inflation
                </a>{" "}
                ·{" "}
                <a
                  href="https://www.canada.ca/en/services/benefits/publicpensions/cpp.html"
                  target="_blank"
                  rel="noreferrer"
                >
                  CPP
                </a>{" "}
                ·{" "}
                <a
                  href="https://www.canada.ca/en/services/benefits/publicpensions/old-age-security.html"
                  target="_blank"
                  rel="noreferrer"
                >
                  OAS
                </a>{" "}
                ·{" "}
                <a
                  href="https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/registered-education-savings-plans-resps/canada-education-savings-programs-cesp/canada-education-savings-grant-cesg.html"
                  target="_blank"
                  rel="noreferrer"
                >
                  CESG eligibility
                </a>
                .
              </p>
            </aside>
            )}
          </div>
        </div>
      </main>
      <ToolsFooter />
    </>
  );
}
export function SeeResults() {
  return (
    <a className="see-results" href="#tool-results">
      See results ↓
    </a>
  );
}
