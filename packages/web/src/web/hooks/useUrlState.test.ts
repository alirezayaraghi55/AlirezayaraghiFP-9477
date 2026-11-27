import { describe, expect, it } from "vitest";
import {
  booleanCodec,
  decodeState,
  encodeState,
  enumCodec,
  numberCodec,
  optionalNumberCodec,
  type Codecs,
} from "./useUrlState";

type State = { p: number; r: number; fr: "monthly" | "weekly"; ft: boolean; tax: number | null };
const defaults: State = { p: 1_000_000, r: 5, fr: "monthly", ft: false, tax: null };
const codecs: Codecs<State> = {
  p: numberCodec(0, 50_000_000),
  r: numberCodec(0, 30),
  fr: enumCodec(["monthly", "weekly"] as const),
  ft: booleanCodec,
  tax: optionalNumberCodec(0, 100_000),
};

describe("URL state", () => {
  it("round-trips every field", () => {
    const state: State = { p: 650_000, r: 4.79, fr: "weekly", ft: true, tax: 420 };
    const query = encodeState(state, defaults, codecs);
    expect(decodeState(`?${query}`, defaults, codecs)).toEqual(state);
  });

  it("leaves out values equal to the default", () => {
    expect(encodeState(defaults, defaults, codecs)).toBe("");
    expect(encodeState({ ...defaults, r: 4.5 }, defaults, codecs)).toBe("r=4.5");
  });

  it("falls back to defaults for invalid or tampered values", () => {
    const state = decodeState("?p=abc&r=99&fr=daily&ft=yes&tax=-5&x=1", defaults, codecs);
    expect(state).toEqual(defaults);
    expect(decodeState("?p=&r=Infinity", defaults, codecs)).toEqual(defaults);
  });

  it("keeps valid fields when others are invalid", () => {
    expect(decodeState("?p=500000&r=oops", defaults, codecs)).toEqual({ ...defaults, p: 500_000 });
  });

  it('writes null as "auto" when the default is a number, and reads it back', () => {
    const withNumber: State = { ...defaults, tax: 300 };
    expect(encodeState({ ...withNumber, tax: null }, withNumber, codecs)).toBe("tax=auto");
    expect(decodeState("?tax=auto", withNumber, codecs).tax).toBeNull();
    expect(decodeState("?tax=250", defaults, codecs).tax).toBe(250);
  });

  it("rounds stored numbers to 4 decimals", () => {
    expect(encodeState({ ...defaults, r: 4.123456 }, defaults, codecs)).toBe("r=4.1235");
  });
});
