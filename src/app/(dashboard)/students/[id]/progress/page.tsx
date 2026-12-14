import type { Metadata } from "next";
import { auth } from "../../../../../../auth";
import { notFound, redirect } from "next/navigation";
import ProgressClient from "@/components/progress/ProgressClient";

export const metadata: Metadata = { title: "Tiến bộ học sinh | MyClass" };

export default async function ProgressPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) redirect("/signin");
  const { id } = await params;
  const studentId = Number(id);
  if (!Number.isInteger(studentId) || studentId <= 0) notFound();
  return <ProgressClient studentId={studentId} />;
}
