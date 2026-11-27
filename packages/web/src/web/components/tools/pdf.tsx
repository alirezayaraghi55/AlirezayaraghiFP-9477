import { useState } from "react";
import { Download, LoaderCircle } from "lucide-react";
import { BEFORE_LABEL, DISCLAIMER } from "../../lib/constants";
/** Builds the plan PDF in the browser from the summary text and every [data-pdf] section. */
export async function downloadPlanPdf({
  title,
  summary,
  rootId = "tool-results",
  notes = [],
  disclaimer = DISCLAIMER,
  beforeLabel = BEFORE_LABEL,
}: {
  title: string;
  summary: string[];
  rootId?: string;
  notes?: string[];
  /** Overrides the default investment disclaimer (e.g. for mortgage tools). */
  disclaimer?: string;
  /** Overrides the before-tax label; pass "" to omit it. */
  beforeLabel?: string;
}) {
  const [{ jsPDF }, { toPng }] = await Promise.all([import("jspdf"), import("html-to-image")]);
  const pdf = new jsPDF({ unit: "mm", format: "a4", compress: true });
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(18);
  pdf.text(title, 15, 20);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(11);
  let y = 32;
  for (const text of [...summary, beforeLabel, ...notes, disclaimer].filter(Boolean)) {
    const lines = pdf.splitTextToSize(text.replaceAll("–", "-").replaceAll("’", "'"), 180);
    const height = lines.length * 5.4;
    if (y + height > 275) {
      pdf.addPage();
      y = 20;
    }
    pdf.text(lines, 15, y);
    y += height + 4;
  }
  const root = document.getElementById(rootId);
  const nodes = root
    ? Array.from(root.querySelectorAll<HTMLElement>("[data-pdf]")).filter(
        (n) => !n.parentElement?.closest("[data-pdf]"),
      )
    : [];
  for (const node of nodes) {
    const image = await toPng(node, {
      backgroundColor: "#ffffff",
      pixelRatio: 2,
      cacheBust: false,
      filter: (n) => !(n instanceof HTMLElement && n.dataset.pdfSkip !== undefined),
    });
    const width = node.offsetWidth,
      height = node.offsetHeight;
    const ratio = height / width;
    const imgWidth = Math.min(180, 245 / ratio),
      imgHeight = imgWidth * ratio;
    pdf.addPage();
    pdf.setFontSize(10);
    pdf.text(title, 15, 12);
    pdf.addImage(image, "PNG", 15, 20, imgWidth, imgHeight, undefined, "FAST");
    pdf.setFontSize(9);
    if (beforeLabel) pdf.text(beforeLabel, 15, 285);
  }
  pdf.save(`${title.toLowerCase().replaceAll(" ", "-")}.pdf`);
}
export function PdfButton({
  title,
  summary,
  rootId = "tool-results",
  notes = [],
}: {
  title: string;
  summary: string[];
  rootId?: string;
  notes?: string[];
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const download = async () => {
    setBusy(true);
    setError("");
    try {
      await downloadPlanPdf({ title, summary, rootId, notes });
    } catch {
      setError("The PDF could not be created. Please try again.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="pdf-action">
      <button type="button" className="tool-button" onClick={download} disabled={busy}>
        {busy ? <LoaderCircle className="spin" size={16} /> : <Download size={16} />}{" "}
        {busy ? "Preparing PDF…" : "Download summary (PDF)"}
      </button>
      {error && (
        <p role="alert" className="field-error">
          {error}
        </p>
      )}
    </div>
  );
}
