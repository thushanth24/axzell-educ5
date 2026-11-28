import Link from "next/link";
import { Header } from "@/features/admin/ui";

export default function AdminNotFound() {
  return (
    <>
      <Header title="Record unavailable" description="This record may have been removed or the address may have changed." />
      <Link href="/admin" className="admin-button">Admin overview</Link>
    </>
  );
}
