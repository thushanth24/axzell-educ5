import { ArrowRight, ListChecks } from "lucide-react";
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
        <div className="grade-card-top">
          <span className="grade-count">
            <ListChecks size={15} aria-hidden="true" />
            {ta.twenty}
          </span>
          <div className="grade-level" aria-label={ta.grade(grade)}>
            <span>{ta.gradeUnit}</span>
            <strong>0{grade}</strong>
          </div>
        </div>
        <div className="grade-summary">
          <h3>{ta.grade(grade)}</h3>
          <p>{gradeDescription(grade)}</p>
        </div>
        <span className="grade-action">
          <span>{ta.start}</span>
          <ArrowRight size={17} aria-hidden="true" />
        </span>
      </Link>
    </article>
  );
}
