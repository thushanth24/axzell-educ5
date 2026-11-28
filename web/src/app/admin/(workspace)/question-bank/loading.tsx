import { Header } from "@/features/admin/ui";

export default function LoadingQuestionBank() {
  return <><Header title="Question Bank" /><p role="status" className="admin-notice">Loading questions…</p></>;
}
