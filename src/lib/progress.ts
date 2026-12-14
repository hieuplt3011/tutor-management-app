/** Per-criterion progress maths for the progress view and the fee slip summary. */

export interface CriterionLike {
  id: number;
  name: string;
  kind: "score" | "yesno";
}

export interface ScoreRow {
  criterionId: number;
  date: string;
  value: number;
}

export interface CriterionMonth {
  month: string;
  /** Average score (score criteria) or share of lessons met, 0–1 (yes/no criteria). */
  value: number;
  count: number;
}

export function monthlyByCriterion(scores: ScoreRow[]): Map<number, CriterionMonth[]> {
  const acc = new Map<number, Map<string, { sum: number; count: number }>>();
  for (const s of scores) {
    const month = s.date.slice(0, 7);
    const byMonth = acc.get(s.criterionId) ?? new Map();
    const cur = byMonth.get(month) ?? { sum: 0, count: 0 };
    cur.sum += s.value;
    cur.count += 1;
    byMonth.set(month, cur);
    acc.set(s.criterionId, byMonth);
  }
  const out = new Map<number, CriterionMonth[]>();
  for (const [id, byMonth] of acc) {
    out.set(
      id,
      [...byMonth.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([month, { sum, count }]) => ({ month, value: sum / count, count }))
    );
  }
  return out;
}

function fmt(n: number): string {
  return (Math.round(n * 10) / 10).toLocaleString("vi-VN");
}

/**
 * One short line per criterion for the month's slip, e.g.
 * "Từ vựng: 3,2 → 4,1" (first vs last lesson of the month) or
 * "Làm bài tập: 6/8 buổi".
 */
export function monthSummaryLines(criteria: CriterionLike[], scores: ScoreRow[]): string[] {
  const lines: string[] = [];
  for (const c of criteria) {
    const rows = scores
      .filter((s) => s.criterionId === c.id)
      .sort((a, b) => a.date.localeCompare(b.date));
    if (rows.length === 0) continue;
    if (c.kind === "yesno") {
      const met = rows.filter((r) => r.value > 0).length;
      lines.push(`${c.name}: ${met}/${rows.length} buổi đạt`);
      continue;
    }
    const avg = rows.reduce((s, r) => s + r.value, 0) / rows.length;
    if (rows.length < 2) {
      lines.push(`${c.name}: ${fmt(avg)}`);
      continue;
    }
    const half = Math.ceil(rows.length / 2);
    const firstAvg = rows.slice(0, half).reduce((s, r) => s + r.value, 0) / half;
    const lastRows = rows.slice(rows.length - half);
    const lastAvg = lastRows.reduce((s, r) => s + r.value, 0) / lastRows.length;
    lines.push(`${c.name}: ${fmt(firstAvg)} → ${fmt(lastAvg)} (TB ${fmt(avg)})`);
  }
  return lines;
}
