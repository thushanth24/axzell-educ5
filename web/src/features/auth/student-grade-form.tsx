"use client";

import { useActionState } from "react";
import { GRADE_OPTIONS } from "@/constants/grades";
import { saveStudentGrade } from "./student-grade-action";

export function StudentGradeForm() {
  const [message, action, pending] = useActionState(saveStudentGrade, "");

  return (
    <form className="panel student-panel student-grade-form" action={action}>
      <fieldset disabled={pending}>
        <legend>Your grade</legend>
        {GRADE_OPTIONS.map(grade => (
          <label key={grade}>
            <input type="radio" name="grade" value={grade} required />
            Grade {grade}
          </label>
        ))}
      </fieldset>
      <p>You can’t change this choice online. Check your grade before saving.</p>
      {message && <p className="student-session-error" role="alert">{message}</p>}
      <button type="submit" className="button primary" disabled={pending}>{pending ? "Saving…" : "Save my grade"}</button>
    </form>
  );
}
