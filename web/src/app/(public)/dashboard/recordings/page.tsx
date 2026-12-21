import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PageContainer } from "@/components/layout/page-container";
import { ta } from "@/constants/tamil";
import { loadClassRecordings } from "@/features/class-recordings/data";
import { VideoExplanation } from "@/features/quiz/video-explanation";
import { selectedStudentGrade, studentServerClient } from "@/lib/supabase/student-grade";
import { formatRecordingDate } from "../../../../../../shared/class-recordings";

export const metadata: Metadata = { title: ta.classRecordings };

export default async function ClassRecordingsPage() {
  const grade = await selectedStudentGrade();
  if (!grade) redirect("/dashboard/choose-grade");

  const supabase = await studentServerClient(false);
  const result = supabase ? await loadClassRecordings(supabase, grade) : null;

  return (
    <PageContainer className="member-home class-recordings">
      <header>
        <Link className="text-link" href="/dashboard">Student dashboard</Link>
        <h1>{ta.classRecordings}</h1>
        <p>{ta.grade(grade)}</p>
      </header>
      {!result || result.error ? <p role="alert">We couldn’t load the class recordings. Refresh to try again.</p>
        : !result.data.length ? <p>No classes are available for Grade {grade} yet.</p>
        : result.data.map(({ id, name, class_recordings: recordings }) => (
          <section key={id} className="panel" aria-labelledby={id}>
            <h2 id={id} dir="auto">{name}</h2>
            {recordings.length ? <ul className="class-recording-list">
              {recordings.map((recording) => (
                <li key={recording.id}>
                  <time dateTime={recording.recorded_on}>{formatRecordingDate(recording.recorded_on, "en-LK")}</time>
                  <VideoExplanation id={recording.youtube_video_id} title={recording.title} />
                </li>
              ))}
            </ul> : <p>No recordings for this class yet.</p>}
          </section>
        ))}
    </PageContainer>
  );
}
