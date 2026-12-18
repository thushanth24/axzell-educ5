import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { GradeLevel } from "@/types/education";
import { classRecordingsSelect } from "../../../../shared/class-recordings";

export function loadClassRecordings(client: SupabaseClient, grade?: GradeLevel) {
  const query = client.from("scholarship_classes")
    .select(classRecordingsSelect)
    .order("grade")
    .order("name")
    .order("recorded_on", { referencedTable: "class_recordings", ascending: false })
    .order("created_at", { referencedTable: "class_recordings", ascending: false });
  return grade === undefined ? query : query.eq("grade", grade);
}
