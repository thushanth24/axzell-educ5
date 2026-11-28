import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { gradeDescription, gradePath } from "@/constants/grades";
import { ta } from "@/constants/tamil";
import type { GradeLevel } from "@/types/education";

export function GradeCard({ grade }: { grade: GradeLevel }) {
  return (
    <article>
      <Link
        className={`grade-card grade-card-${grade}`}
        href={gradePath(grade)}
        aria-label={`${ta.grade(grade)} · ${ta.start}`}
      >
        <div className="grade-summary">
          <h3>{ta.grade(grade)}</h3>
          <p>{gradeDescription(grade)}</p>
        </div>
        <ArrowRight size={19} aria-hidden="true" />
      </Link>
    </article>
  );
}
