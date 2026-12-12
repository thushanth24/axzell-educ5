import { HomeScreen } from "@/features/home";
import { selectedStudentGrade } from "@/lib/supabase/student-grade";
import { redirect } from "next/navigation";

export default async function DashboardPage() {
  const grade = await selectedStudentGrade();
  if (!grade) redirect("/dashboard/choose-grade");
  return <HomeScreen grade={grade} />;
}
