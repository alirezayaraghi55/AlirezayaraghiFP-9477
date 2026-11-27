// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { InflationBadge, RiskSelector } from "./controls";

const inflation = vi.hoisted(() => ({ rate: 0.03, headlineRate: 0.031 as number | null, month: "2026-09-01" as string | null, source: "Bank of Canada" as const, isFallback: false, isLoading: false }));
vi.mock("../../hooks/useInflation", () => ({ useInflation: () => inflation }));
afterEach(cleanup);
describe("dropdown-only investment controls", () => {
  it("shows the Balanced dropdown and summary without a number input or rate slider", () => {
    render(<RiskSelector mix={{ id: "balanced", rate: 0.05 }} onChange={vi.fn()} />);
    expect(screen.getByRole("combobox", { name: "Choose your investment type" })).toBeTruthy();
    expect(screen.queryByRole("spinbutton")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
    expect(screen.getByText("Balanced · 5.0% average per year · Medium risk")).toBeTruthy();
  });
  it("shows the small bounded number input only for Custom rate", () => {
    const { rerender } = render(
      <RiskSelector mix={{ id: "custom", rate: 0.065 }} onChange={vi.fn()} />,
    );
    const box = screen.getByRole("spinbutton", { name: "Your expected return (% per year)" });
    expect(box.getAttribute("min")).toBe("0");
    expect(box.getAttribute("max")).toBe("12");
    expect(box.getAttribute("step")).toBe("0.1");
    expect(screen.queryByRole("slider")).toBeNull();
    expect(screen.queryByText("Custom rate", { selector: ".risk-pill" })).toBeNull();
    rerender(<RiskSelector mix={{ id: "income", rate: 0.03 }} onChange={vi.fn()} />);
    expect(screen.queryByRole("spinbutton")).toBeNull();
  });
  it("hides best/worst for Savings and restores it for market and custom types", () => {
    const props = { onChange: vi.fn(), onBandChange: vi.fn(), band: true };
    const { rerender } = render(<RiskSelector {...props} mix={{ id: "savings", rate: 0.02 }} />);
    expect(screen.queryByRole("checkbox", { name: "Show best / worst case" })).toBeNull();
    expect(screen.getByText("Your amount doesn't go down, but growth is slower.")).toBeTruthy();
    rerender(<RiskSelector {...props} mix={{ id: "balanced", rate: 0.05 }} />);
    expect(screen.getByRole("checkbox", { name: "Show best / worst case" })).toBeTruthy();
    rerender(<RiskSelector {...props} mix={{ id: "custom", rate: 0.04 }} />);
    expect(screen.getByRole("checkbox", { name: "Show best / worst case" })).toBeTruthy();
  });
});


describe("headline and projection inflation badge", () => {
  beforeEach(() => {
    Object.assign(inflation, { rate: 0.03, headlineRate: 0.031, month: "2026-09-01", isFallback: false, isLoading: false });
  });
  it("shows headline separately from the capped projection", () => {
    render(<InflationBadge />);
    expect(screen.getByText(/Headline CPI: 3.1%/)).toBeTruthy();
    expect(screen.getByText(/Sep 2026/)).toBeTruthy();
    expect(screen.getByText("Projection inflation: 3.0% · capped at 1–3%")).toBeTruthy();
  });
  it("shows equal in-range values", () => {
    Object.assign(inflation, { rate: 0.024, headlineRate: 0.024 });
    render(<InflationBadge />);
    expect(screen.getByText(/Headline CPI: 2.4%/)).toBeTruthy();
    expect(screen.getByText(/Projection inflation: 2.4%/)).toBeTruthy();
  });
  it("does not claim headline data while loading", () => {
    inflation.isLoading = true;
    render(<InflationBadge />);
    expect(screen.getByText("Loading inflation…")).toBeTruthy();
    expect(screen.queryByText(/Headline CPI/)).toBeNull();
    inflation.isLoading = false;
  });
  it("labels fallback as an assumption, never actual CPI", () => {
    Object.assign(inflation, { rate: 0.02, headlineRate: null, month: null, isFallback: true });
    render(<InflationBadge />);
    expect(screen.getByText("Headline CPI unavailable")).toBeTruthy();
    expect(screen.getByText("Projection inflation: 2.0% · Bank of Canada target fallback")).toBeTruthy();
    expect(screen.queryByText(/updated automatically/)).toBeNull();
  });
});
