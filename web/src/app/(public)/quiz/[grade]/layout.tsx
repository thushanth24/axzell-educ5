import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GRADE_OPTIONS, parseGrade } from "@/constants/grades";

export const metadata: Metadata = {
  robots: { index: false, follow: false, noarchive: true },
};

export const dynamicParams = false;

export function generateStaticParams() {
  return GRADE_OPTIONS.map((grade) => ({ grade: String(grade) }));
}

export default async function QuizLayout({ children, params }: LayoutProps<"/quiz/[grade]">) {
  if (!parseGrade((await params).grade)) notFound();
  return children;
}
