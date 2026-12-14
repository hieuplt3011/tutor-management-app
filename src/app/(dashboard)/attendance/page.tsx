import type { Metadata } from "next";
import { auth } from "../../../../auth";
import { redirect } from "next/navigation";
import AttendanceClient from "@/components/attendance/AttendanceClient";

export const metadata: Metadata = { title: "Điểm danh | MyClass" };

export default async function AttendancePage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const session = await auth();
  if (!session) redirect("/signin");
  const { date } = await searchParams;
  const valid = date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : undefined;
  // key: a new ?date= from the schedule screen remounts with that day selected.
  return <AttendanceClient key={valid ?? "today"} initialDate={valid} />;
}
