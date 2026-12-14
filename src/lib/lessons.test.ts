import { describe, expect, it } from "vitest";
import { eachDate, expandLessons, monthRange } from "./lessons";

describe("monthRange", () => {
  it("handles month lengths and leap years", () => {
    expect(monthRange("2026-12")).toEqual({ from: "2026-12-01", to: "2026-12-31" });
    expect(monthRange("2028-02")).toEqual({ from: "2028-02-01", to: "2028-02-29" });
    expect(monthRange("2026-02").to).toBe("2026-02-28");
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
