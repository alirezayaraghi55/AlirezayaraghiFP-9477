// @vitest-environment jsdom
import { renderHook } from "@testing-library/react";
import { vi, it, expect } from "vitest";
vi.mock("../queries/inflation", () => ({
  useInflationQuery: () => ({ data: undefined, isLoading: false, isError: true }),
}));
import { useInflation } from "./useInflation";
it("returns2% fallback when the inflation API is unavailable", () => {
  const { result } = renderHook(() => useInflation());
  expect(result.current.rate).toBe(0.02);
  expect(result.current.headlineRate).toBeNull();
  expect(result.current.isFallback).toBe(true);
});
