import { describe, expect, it } from "vitest";
import { toMinor, toMajor, formatMoney, sumMoney, isPositiveAmount } from "../src/domain/money";
import { periodKey } from "../src/domain/periods";

describe("money", () => {
  it("round-trips major/minor units", () => {
    expect(toMinor(20.5)).toBe(2050);
    expect(toMajor(2050)).toBe(20.5);
    expect(toMinor(0.01)).toBe(1);
  });

  it("rejects non-finite amounts", () => {
    expect(() => toMinor(Number.NaN)).toThrow();
    expect(() => toMinor(Number.POSITIVE_INFINITY)).toThrow();
  });

  it("formats USD", () => {
    expect(formatMoney(2050)).toBe("$20.50");
    expect(formatMoney(0)).toBe("$0.00");
    expect(formatMoney(123456)).toBe("$1,234.56");
  });

  it("sums amounts", () => {
    expect(sumMoney([100, 200, 50])).toBe(350);
  });

  it("validates positive integer amounts", () => {
    expect(isPositiveAmount(1)).toBe(true);
    expect(isPositiveAmount(0)).toBe(false);
    expect(isPositiveAmount(-1)).toBe(false);
    expect(isPositiveAmount(1.5)).toBe(false);
  });
});

describe("period keys", () => {
  const date = new Date("2026-10-24T15:00:00Z"); // Saturday

  it("monthly key is year-month", () => {
    expect(periodKey(date, "monthly")).toBe("2026-10");
  });

  it("daily key is full date", () => {
    expect(periodKey(date, "daily")).toBe("2026-10-24");
  });

  it("weekly keys map to the Monday of the week", () => {
    expect(periodKey(date, "weekly")).toBe(periodKey(new Date("2026-10-19T01:00:00Z"), "weekly"));
    expect(periodKey(date, "weekly")).not.toBe(periodKey(new Date("2026-10-18T01:00:00Z"), "weekly"));
  });

  it("all-time is a constant", () => {
    expect(periodKey(date, "all-time")).toBe("all");
  });
});
