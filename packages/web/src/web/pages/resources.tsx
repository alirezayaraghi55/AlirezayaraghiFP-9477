import { useEffect } from "react";
import { Link } from "wouter";
import { ArrowRight, ArrowUpRight, ChevronDown, Download, FileText } from "lucide-react";
import { ToolTrustChips, ToolsFooter, ToolsHeader, ToolsHero } from "../components/tools/layout";
import { FACT_SHEETS, FACT_SHEET_BUNDLE, FACT_SHEET_DIRECTORY, FACT_SHEET_TOTAL } from "../lib/resources";
import "./resources.css";

export default function Resources() {
  useEffect(() => {
    const oldTitle = document.title;
    const meta = document.querySelector('meta[name="description"]');
    const oldDescription = meta?.getAttribute("content");
    document.title = "Fact Sheets | Ali-Reza Yaraghi";
    meta?.setAttribute("content", "Free 2026 Canadian registered account fact sheets. Learn the basics of TFSAs, RRSPs and RRIFs, FHSAs, RESPs and RDSPs.");
    window.scrollTo({ top: 0, behavior: "instant" });
    return () => {
      document.title = oldTitle;
      if (oldDescription != null) meta?.setAttribute("content", oldDescription);
    };
  }, []);

  return (
    <>
      <a className="skip-link" href="#resources-main">Skip to content</a>
      <ToolsHeader />
      <main id="resources-main" className="tools-page tools-landing resources-page">
        <div className="tools-shell" id="tools-top">
          <ToolsHero
            eyebrow="RESOURCES / LEARN THE BASICS"
            title="Fact Sheets"
            subtitle="Simple, one-page guides to Canada's registered accounts. Free to download."
            chips={<ToolTrustChips first="Free download" second="Updated for 2026" />}
          />
          <div className="tools-container tools-body resources-body">
            <section aria-labelledby="registered-sheets">
              <h2 id="registered-sheets" className="resources-heading">Registered Account Fact Sheets</h2>
              <div className="resources-grid">
                {FACT_SHEETS.map((sheet) => {
                  const pdf = `${FACT_SHEET_DIRECTORY}/${sheet.filename}`;
                  return (
                    <article key={sheet.id} className="tool-card resource-sheet" aria-labelledby={`sheet-${sheet.id}`}>
                      <div className="resource-sheet-top">
                        <div className="landing-icon"><sheet.icon size={26} aria-hidden="true" /></div>
                        <span className="resource-format">PDF · {sheet.pages} pages</span>
                      </div>
                      <h3 id={`sheet-${sheet.id}`}>
                        {sheet.title}
                        <span>{sheet.name}</span>
                      </h3>
                      <p className="resource-description">{sheet.description}</p>
                      <div className="resource-actions">
                        <a className="tool-button secondary" href={pdf} target="_blank" rel="noopener noreferrer" aria-label={`View ${sheet.title} fact sheet (opens in a new tab)`}>
                          <FileText size={17} aria-hidden="true" /> View
                        </a>
                        <a className="tool-button" href={pdf} download={sheet.filename} aria-label={`Download ${sheet.title} fact sheet`}>
                          <Download size={17} aria-hidden="true" /> Download
                        </a>
                      </div>
                      {sheet.tool && (
                        <Link href={sheet.tool.href} className="resource-related">
                          {sheet.tool.label} <ArrowRight size={16} aria-hidden="true" />
                        </Link>
                      )}
                      <details className="resource-summary">
                        <summary>Quick summary <ChevronDown size={18} aria-hidden="true" /></summary>
                        <ul>
                          {sheet.summary.map((bullet) => <li key={bullet}>{bullet}</li>)}
                        </ul>
                        {sheet.source && <a href={sheet.source.href} className="resource-related">{sheet.source.label} <ArrowUpRight size={15} aria-hidden="true" /></a>}
                      </details>
                    </article>
                  );
                })}
              </div>
              <div className="resource-bundle">
                <a className="tool-button" href={`${FACT_SHEET_DIRECTORY}/${FACT_SHEET_BUNDLE}`} download={FACT_SHEET_BUNDLE}>
                  <Download size={18} aria-hidden="true" /> Download all fact sheets ({FACT_SHEET_TOTAL} pages)
                </a>
              </div>
            </section>
            <section className="tool-card resource-cta" aria-labelledby="resource-contact">
              <h2 id="resource-contact">Have questions about your accounts?</h2>
              <a className="tool-button" href="/#contact">Book a free review with Ali <ArrowUpRight size={18} aria-hidden="true" /></a>
            </section>
            <p className="tools-bottom-note resource-note">For information only. Amounts for 2026. Speak to a qualified advisor about your situation.</p>
          </div>
        </div>
      </main>
      <ToolsFooter />
    </>
  );
}
