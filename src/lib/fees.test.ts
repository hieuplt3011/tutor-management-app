import { describe, expect, it } from "vitest";
import { isCharged, resolveFee, summarizeCharges } from "./fees";

describe("resolveFee", () => {
  it("prefers the student, then the class, then the default", () => {
    expect(resolveFee(450000, 400000, 300000)).toBe(450000);
    expect(resolveFee(null, "400000", 300000)).toBe(400000);
    expect(resolveFee(null, 0, 300000)).toBe(300000);
    expect(resolveFee(undefined, null, null)).toBe(0);
  });
});

describe("isCharged", () => {
  it("charges unexcused absences only when enabled", () => {
    expect(isCharged("present", false)).toBe(true);
    expect(isCharged("excused", true)).toBe(false);
    expect(isCharged("unexcused", false)).toBe(false);
    expect(isCharged("unexcused", true)).toBe(true);
  });
});

describe("summarizeCharges", () => {
  it("matches the plan's example: 8 lessons × 400.000 đ", () => {
    const rows = Array.from({ length: 8 }, (_, i) => ({
      date: `2026-12-${String(i + 1).padStart(2, "0")}`,
      status: "present" as const,
      fee: "400000",
    }));
    rows.push({ date: "2026-12-20", status: "excused" as never, fee: "400000" });
    const s = summarizeCharges(rows, false);
    expect(s.lessons).toBe(8);
    expect(s.total).toBe(3_200_000);
    expect(s.feePerLesson).toBe(400000);
  });

  it("keeps old prices after a fee change and skips cancelled lessons", () => {
    const s = summarizeCharges(
      [
        { date: "2026-12-10", status: "present", fee: 450000 },
        { date: "2026-12-03", status: "present", fee: 400000 },
        { date: "2026-12-17", status: "present", fee: 450000, lessonStatus: "cancelled" },
        { date: "2026-12-24", status: "unexcused", fee: 450000 },
      ],
      true
    );
    expect(s.lessons).toBe(3);
    expect(s.total).toBe(1_300_000);
    expect(s.dates).toEqual(["2026-12-03", "2026-12-10", "2026-12-24"]);
    expect(s.feePerLesson).toBeNull();
  });
});
