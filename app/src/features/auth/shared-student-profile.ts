import type { SupabaseClient, User } from '@supabase/supabase-js';
import { parseGrade } from '@/constants/grades';
import type { GradeLevel } from '@/types/education';

export function savedStudentName(user: User) {
  const name = user.user_metadata.student_name;
  return typeof name === 'string' ? name.trim().replace(/\s+/g, ' ').slice(0, 80) : '';
}

export async function readSharedStudentGrade(client: SupabaseClient, userId: string) {
  const { data, error } = await client.from('scholarship_student_grades')
    .select('grade').eq('user_id', userId).maybeSingle();
  if (error) throw error;
  return parseGrade(data?.grade);
}

export async function ensureSharedStudentGrade(client: SupabaseClient, userId: string, grade: GradeLevel) {
  const { data, error } = await client.from('scholarship_student_grades')
    .upsert({ user_id: userId, grade }, { onConflict: 'user_id', ignoreDuplicates: true })
    .select('grade').maybeSingle();
  if (error) throw error;

  const savedGrade = parseGrade(data?.grade) ?? await readSharedStudentGrade(client, userId);
  if (!savedGrade) throw new Error('The student grade could not be saved');
  return savedGrade;
}
