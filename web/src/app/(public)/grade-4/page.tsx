import type { Metadata } from "next";
import { ta } from "@/constants/tamil";
import { GradeDashboard } from "@/features/quiz/quiz-experience";

export const metadata: Metadata = { title: ta.grade(4) };

export default function GradeFourPage() {
  return <GradeDashboard grade={4} />;
}
