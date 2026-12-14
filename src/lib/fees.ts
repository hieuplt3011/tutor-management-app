/**
 * Monthly fee = lessons counted in the month × fee per lesson.
 *
 * The fee is copied onto each attendance row when it is first marked, so a
 * change of price applies from that day on and past lessons keep their price.
 */

export type AttendanceStatus = "present" | "excused" | "unexcused";

export const ATTENDANCE_LABELS: Record<AttendanceStatus, string> = {
  present: "Có mặt",
  excused: "Vắng có phép",
  unexcused: "Vắng không phép",
};

/** Present always counts; an unexcused absence counts only when the setting says so. */
export function isCharged(status: AttendanceStatus, chargeUnexcused: boolean): boolean {
  return status === "present" || (chargeUnexcused && status === "unexcused");
}

/** The student's own fee if set, otherwise the class fee, otherwise the teacher default. */
export function resolveFee(
  studentFee: number | string | null | undefined,
  classFee: number | string | null | undefined,
  defaultFee: number | string | null | undefined
): number {
  for (const f of [studentFee, classFee, defaultFee]) {
    if (f !== null && f !== undefined && f !== "" && Number(f) > 0) return Number(f);
  }
  return 0;
}

export interface ChargeRow {
  date: string;
  status: AttendanceStatus;
  fee: number | string;
  /** Status of the lesson itself: a cancelled lesson never counts. */
  lessonStatus?: "scheduled" | "extra" | "cancelled";
}

export interface MonthSummary {
  lessons: number;
  total: number;
  /** Dates of counted lessons, sorted. */
  dates: string[];
  /** The fee if every counted lesson had the same price, else null (mixed). */
  feePerLesson: number | null;
}

export function summarizeCharges(rows: ChargeRow[], chargeUnexcused: boolean): MonthSummary {
  const counted = rows
    .filter((r) => r.lessonStatus !== "cancelled" && isCharged(r.status, chargeUnexcused))
    .sort((a, b) => a.date.localeCompare(b.date));
  const fees = new Set(counted.map((r) => Number(r.fee)));
  return {
    lessons: counted.length,
    total: counted.reduce((s, r) => s + Number(r.fee), 0),
    dates: counted.map((r) => r.date),
    feePerLesson: fees.size === 1 ? [...fees][0] : null,
  };
}
