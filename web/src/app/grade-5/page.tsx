import type { Metadata } from "next";
import { ta } from "@/constants/tamil";
import { GradeDashboard } from "@/features/quiz/quiz-experience";

export const metadata: Metadata = { title: ta.grade(5) };

export default function GradeFivePage() {
  return <GradeDashboard grade={5} />;
}
