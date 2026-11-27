import { ArrowRight, BookOpen, GraduationCap, ListChecks } from "lucide-react";
import Link from "next/link";
import { gradeDescription, gradePath } from "@/constants/grades";
import { ta } from "@/constants/tamil";
import type { GradeLevel } from "@/types/education";

export function GradeCard({ grade }: { grade: GradeLevel }) {
  const Symbol = grade === 4 ? BookOpen : GraduationCap;

  return (
    <article>
      <Link
        className={`grade-card grade-card-${grade}`}
        href={gradePath(grade)}
        aria-label={`${ta.grade(grade)} · ${ta.start}`}
      >
        <h3 aria-label={ta.grade(grade)} className="grade-level">
          <span>{ta.gradeUnit}</span>
          <strong>{grade}</strong>
        </h3>
        <div className="grade-summary">
          <span className="grade-count">
            <ListChecks size={15} aria-hidden="true" />
            {ta.twenty}
          </span>
          <p>{gradeDescription(grade)}</p>
          <span className="grade-action">
            {ta.start}
            <ArrowRight size={16} aria-hidden="true" />
          </span>
        </div>
        <Symbol className="grade-watermark" aria-hidden="true" size={130} strokeWidth={0.65} />
      </Link>
    </article>
  );
}
