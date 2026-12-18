import { ChevronDown, ChevronRight, ExternalLink, Plus, Video } from "lucide-react";
import Link from "next/link";
import { GRADE_OPTIONS } from "@/constants/grades";
import { ActionForm } from "@/features/admin/form";
import { Badge, GradeSelect, Header, picked, queryLink } from "@/features/admin/ui";
import { createClassRecording, createScholarshipClass } from "@/features/class-recordings/actions";
import { loadClassRecordings } from "@/features/class-recordings/data";
import { videoHost } from "@/lib/quiz/video-host";
import { requireAdmin } from "@/lib/supabase/admin";
import { formatRecordingDate } from "../../../../../../shared/class-recordings";

const recordingsPath = "/admin/class-recordings";

export default async function AdminClassRecordingsPage({ searchParams }: PageProps<"/admin/class-recordings">) {
  const { supabase } = await requireAdmin();
  const classId = picked((await searchParams).class);
  const { data: classes, error } = await loadClassRecordings(supabase);

  if (error) {
    return <>
      <Header title="Class recordings" />
      <p className="admin-notice error" role="alert">We couldn’t load the classes. Refresh to try again.</p>
    </>;
  }

  const selected = classes.find(({ id }) => id === classId) ?? classes[0];
  const recordings = selected?.class_recordings ?? [];

  return (
    <>
      <Header title="Class recordings" />
      <div className="admin-recordings-layout">
        <section className="admin-panel admin-recordings-classes" aria-labelledby="recordings-classes-title">
          <h2 id="recordings-classes-title">Classes</h2>
          {classes.length > 0 && (
            <nav aria-labelledby="recordings-classes-title" className="admin-recordings-class-nav">
              {GRADE_OPTIONS.map((grade) => {
                const gradeClasses = classes.filter((item) => item.grade === grade);
                if (!gradeClasses.length) return null;
                return <div key={grade}>
                  <h3 id={`recordings-grade-${grade}`}>Grade {grade}</h3>
                  <ul aria-labelledby={`recordings-grade-${grade}`}>
                    {gradeClasses.map(({ id, name, class_recordings }) => (
                      <li key={id}>
                        <Link href={`${queryLink(recordingsPath, { class: id })}#recording-class`}
                          aria-current={id === selected?.id ? "true" : undefined}>
                          <span><strong dir="auto">{name}</strong><small>{class_recordings.length} {class_recordings.length === 1 ? "recording" : "recordings"}</small></span>
                          <ChevronRight aria-hidden size={17} />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>;
              })}
            </nav>
          )}
          <details className="admin-recordings-new-class" key={selected?.id ?? "empty"} open={!selected}>
            <summary><Plus size={17} aria-hidden />New class<ChevronDown size={17} aria-hidden className="admin-recordings-chevron" /></summary>
            <ActionForm action={createScholarshipClass}>
              <label>Class name<input name="name" dir="auto" required maxLength={120} /></label>
              <label>Grade<GradeSelect /></label>
              <button type="submit" className="admin-button">Create class</button>
            </ActionForm>
          </details>
        </section>

        <section id="recording-class" className="admin-panel admin-recordings-workspace"
          aria-labelledby="recording-class-title" tabIndex={-1}>
          <header className="admin-recordings-class-heading">
            <span className="admin-icon"><Video size={21} aria-hidden /></span>
            <div>
              {selected && <Badge tone="green">Grade {selected.grade}</Badge>}
              <h2 id="recording-class-title" dir="auto">{selected?.name ?? "Create your first class"}</h2>
            </div>
          </header>

          {selected ? (
            <>
              <div className="admin-recordings-form">
                <h3>Add a recording</h3>
                <ActionForm action={createClassRecording} key={selected.id}>
                  <input type="hidden" name="class_id" value={selected.id} />
                  <div className="admin-recordings-fields">
                    <label>Recording title<input name="title" dir="auto" required maxLength={160} /></label>
                    <label>Recording date<input name="recorded_on" type="date" min="0001-01-01" max="9999-12-31" required /></label>
                  </div>
                  <label>Unlisted YouTube link
                    <input name="youtube_url" type="url" placeholder="https://youtu.be/…" required maxLength={2048} />
                    <small>Enable embedding in YouTube Studio so students can watch in the app and on the web.</small>
                  </label>
                  <button type="submit" className="admin-button"><Plus size={17} aria-hidden />Add recording</button>
                </ActionForm>
              </div>
              <div className="admin-recordings-library">
                <h3>Saved recordings</h3>
                {recordings.length ? (
                  <ul>
                    {recordings.map((recording) => (
                      <li key={recording.id}>
                        <div>
                          <strong dir="auto">{recording.title}</strong>
                          <time dateTime={recording.recorded_on}>{formatRecordingDate(recording.recorded_on, "en-LK")}</time>
                        </div>
                        <a className="admin-button secondary-action" href={videoHost.watchUrl(recording.youtube_video_id)}
                          aria-label={`Open ${recording.title} on YouTube`} target="_blank" rel="noreferrer">
                          YouTube <ExternalLink size={15} aria-hidden />
                        </a>
                      </li>
                    ))}
                  </ul>
                ) : <p className="admin-muted">No recordings for this class yet.</p>}
              </div>
            </>
          ) : <p className="admin-muted">Give the class a name and grade to start adding recordings.</p>}
        </section>
      </div>
    </>
  );
}
