import type { Metadata } from "next";
import { auth } from "../../../../../auth";
import { redirect } from "next/navigation";
import CalendarClient from "@/components/calendar/CalendarClient";

export const metadata: Metadata = { title: "Lịch theo hoá đơn | MyClass" };

/** The original per-student calendar built from invoice sessions. */
export default async function SessionsCalendarPage() {
  const session = await auth();
  if (!session) redirect("/signin");
  return <CalendarClient />;
}
