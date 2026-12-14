import { describe, expect, it } from "vitest";
import { billingPeriod, clampBillingDay, eachDate, expandLessons, monthRange, periodOf } from "./lessons";

describe("monthRange", () => {
  it("handles month lengths and leap years", () => {
    expect(monthRange("2026-12")).toEqual({ from: "2026-12-01", to: "2026-12-31" });
    expect(monthRange("2028-02")).toEqual({ from: "2028-02-01", to: "2028-02-29" });
    expect(monthRange("2026-02").to).toBe("2026-02-28");
  });
});

describe("billingPeriod", () => {
  it("is the calendar month when the period starts on the 1st", () => {
    expect(billingPeriod("2026-12", 1)).toEqual(monthRange("2026-12"));
  });
  it("runs from the start day to the day before it next month", () => {
    expect(billingPeriod("2026-12", 15)).toEqual({ from: "2026-12-15", to: "2027-01-14" });
    expect(billingPeriod("2026-01", 15)).toEqual({ from: "2026-01-15", to: "2026-02-14" });
    expect(billingPeriod("2026-01", 28)).toEqual({ from: "2026-01-28", to: "2026-02-27" });
  });
  it("clamps the start day to 1–28", () => {
    expect(clampBillingDay(31)).toBe(28);
    expect(clampBillingDay(0)).toBe(1);
    expect(clampBillingDay(null)).toBe(1);
  });
});

describe("periodOf", () => {
  it("finds the period that contains a date", () => {
    expect(periodOf("2026-12-14", 15)).toBe("2026-11");
    expect(periodOf("2026-12-15", 15)).toBe("2026-12");
    expect(periodOf("2027-01-14", 15)).toBe("2026-12");
    expect(periodOf("2027-01-03", 15)).toBe("2026-12");
    expect(periodOf("2026-12-01", 1)).toBe("2026-12");
  });
  it("tiles the year with no gaps or overlaps", () => {
    for (let d = "2026-01-01"; d <= "2027-12-31"; ) {
      const p = billingPeriod(periodOf(d, 15), 15);
      expect(d >= p.from && d <= p.to).toBe(true);
      const dt = new Date(d + "T00:00:00Z"); dt.setUTCDate(dt.getUTCDate() + 1);
      d = dt.toISOString().slice(0, 10);
    }
  });
});

describe("eachDate", () => {
  it("is inclusive and crosses month ends", () => {
    expect(eachDate("2026-11-29", "2026-12-02")).toEqual([
      "2026-11-29",
      "2026-11-30",
      "2026-12-01",
      "2026-12-02",
    ]);
  });
});

describe("expandLessons", () => {
  // 2026-12-14 is a Monday (dayOfWeek 1).
  const slots = [
    { classId: 1, dayOfWeek: 1, startTime: "18:00", endTime: "19:30" },
    { classId: 1, dayOfWeek: 3, startTime: "18:00", endTime: "19:30" },
    { classId: 2, dayOfWeek: 1, startTime: "08:00", endTime: "09:00" },
  ];

  it("builds lessons from weekly slots", () => {
    const out = expandLessons(slots, [], "2026-12-14", "2026-12-20");
    expect(out.map((l) => `${l.date} ${l.startTime} c${l.classId}`)).toEqual([
      "2026-12-14 08:00 c2",
      "2026-12-14 18:00 c1",
      "2026-12-16 18:00 c1",
    ]);
    expect(out.every((l) => l.id === null && l.fromSlot)).toBe(true);
  });

  it("lets a stored lesson replace the slot and keeps extra lessons", () => {
    const out = expandLessons(
      slots,
      [
        { id: 7, classId: 1, date: "2026-12-14", startTime: "18:00", endTime: "19:30", status: "cancelled", note: "Nghỉ lễ" },
        { id: 8, classId: 1, date: "2026-12-19", startTime: "09:00", endTime: "10:30", status: "extra", note: null },
        { id: 9, classId: 1, date: "2026-12-30", startTime: "09:00", endTime: "10:30", status: "extra", note: null },
      ],
      "2026-12-14",
      "2026-12-20"
    );
    const c1 = out.filter((l) => l.classId === 1);
    expect(c1).toHaveLength(3);
    expect(c1[0]).toMatchObject({ id: 7, status: "cancelled", fromSlot: true });
    expect(c1[2]).toMatchObject({ id: 8, status: "extra", fromSlot: false });
  });
});
