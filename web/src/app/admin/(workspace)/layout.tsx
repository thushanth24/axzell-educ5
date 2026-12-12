import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { LogOut } from "lucide-react";
import { academy } from "@/constants/academy";
import { requireAdmin } from "@/lib/supabase/admin";
import { adminLogout } from "@/features/admin/actions";
import { AdminNavigation } from "@/features/admin/navigation";

export default async function WorkspaceLayout({ children }: { children: ReactNode }) {
  await requireAdmin();
  return (
    <div className="admin-workspace">
      <a className="skip-link" href="#admin-main">Skip to content</a>
      <aside className="admin-sidebar">
        <Link className="admin-brand" href="/admin">
          <Image src={academy.logo} alt="" width={40} height={40} unoptimized />
          <span><strong>{academy.name}</strong><small>Administration</small></span>
        </Link>
        <AdminNavigation />
        <div className="admin-sidebar-bottom">
          <Link href="/">Student website</Link>
          <form action={adminLogout}><button type="submit"><LogOut size={17} aria-hidden />Sign out</button></form>
        </div>
      </aside>
      <main id="admin-main" className="admin-content">{children}</main>
    </div>
  );
}
