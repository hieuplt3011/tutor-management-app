import type { Metadata } from "next";
import { auth } from "../../../../auth";
import { redirect } from "next/navigation";
import ClassesClient from "@/components/classes/ClassesClient";

export const metadata: Metadata = { title: "Lớp học | MyClass" };

export default async function ClassesPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>;
}) {
  const session = await auth();
  if (!session) redirect("/signin");
  const { new: openNew } = await searchParams;
  return <ClassesClient openNew={openNew === "1"} />;
}
