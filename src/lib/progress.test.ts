import { describe, expect, it } from "vitest";
import { monthSummaryLines, monthlyByCriterion } from "./progress";

const criteria = [
  { id: 1, name: "Từ vựng", kind: "score" as const },
  { id: 2, name: "Làm bài tập", kind: "yesno" as const },
];

describe("monthlyByCriterion", () => {
  it("averages per criterion per month", () => {
    const m = monthlyByCriterion([
      { criterionId: 1, date: "2026-11-30", value: 2 },
      { criterionId: 1, date: "2026-12-01", value: 3 },
      { criterionId: 1, date: "2026-12-08", value: 5 },
    ]);
    expect(m.get(1)).toEqual([
      { month: "2026-11", value: 2, count: 1 },
      { month: "2026-12", value: 4, count: 2 },
    ]);
  });
});

describe("monthSummaryLines", () => {
  it("shows the trend for scores and a count for yes/no", () => {
    const lines = monthSummaryLines(criteria, [
      { criterionId: 1, date: "2026-12-01", value: 3 },
      { criterionId: 1, date: "2026-12-03", value: 3 },
      { criterionId: 1, date: "2026-12-08", value: 4 },
      { criterionId: 1, date: "2026-12-10", value: 5 },
      { criterionId: 2, date: "2026-12-01", value: 1 },
      { criterionId: 2, date: "2026-12-03", value: 0 },
    ]);
    expect(lines).toEqual(["Từ vựng: 3 → 4,5 (TB 3,8)", "Làm bài tập: 1/2 buổi đạt"]);
  });
});
