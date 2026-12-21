"use client";

import { useActionState, useState } from "react";
import { GRADE_OPTIONS } from "@/constants/grades";
import { ta } from "@/constants/tamil";
import { saveStudentGrade } from "./student-grade-action";

export function StudentGradeForm() {
  const [name, setName] = useState("");
  const [gradeChoice, setGradeChoice] = useState("");
  const [message, action, pending] = useActionState(saveStudentGrade, "");

  return (
    <form className="panel student-panel student-grade-form" action={action}>
      <fieldset disabled={pending}>
        <label className="student-name-field">
          {ta.studentName}
          <input name="name" autoComplete="name" maxLength={80} required value={name} onChange={event => setName(event.target.value)} />
        </label>
      </fieldset>
      <fieldset disabled={pending}>
        <legend>Your grade</legend>
        {GRADE_OPTIONS.map(grade => (
          <label key={grade}>
            <input type="radio" name="grade" value={grade} checked={gradeChoice === String(grade)} onChange={event => setGradeChoice(event.target.value)} required />
            {ta.grade(grade)}
          </label>
        ))}
      </fieldset>
      <p>You can’t change this choice online. Check your grade before saving.</p>
      {message && <p className="student-session-error" role="alert">{message}</p>}
      <button type="submit" className="button primary" disabled={pending}>{pending ? "Saving…" : "Save my profile"}</button>
    </form>
  );
}
