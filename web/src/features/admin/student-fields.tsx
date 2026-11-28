import { GradeSelect } from "./ui";
import type { Student } from "./data";

export function StudentFields({ student }: { student?: Student }) {
  return (
    <>
      <label>Student name<input name="name" defaultValue={student?.name ?? ""} maxLength={120} required /></label>
      <label>Grade<GradeSelect value={student?.grade} /></label>
    </>
  );
}
