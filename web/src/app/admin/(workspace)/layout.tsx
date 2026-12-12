import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ExternalLink, LogOut } from "lucide-react";
import { academy } from "@/constants/academy";
import { requireAdmin } from "@/lib/supabase/admin";
import { adminLogout } from "@/features/admin/actions";
import { AdminContent, AdminSidebar } from "@/features/admin/navigation";

export default async function WorkspaceLayout({ children }: { children: ReactNode }) {
  await requireAdmin();
  return (
    <div className="admin-workspace">
      <a className="skip-link" href="#admin-main">Skip to content</a>
      <AdminSidebar
        brand={(
          <Link className="admin-brand" href="/admin">
            <Image src={academy.logo} alt="" width={36} height={36} unoptimized />
            <span><strong>{academy.name}</strong><small>Administration</small></span>
          </Link>
        )}
        actions={(
          <div className="admin-sidebar-actions">
            <Link href="/"><ExternalLink size={17} aria-hidden />Student website</Link>
            <form action={adminLogout}>
              <button type="submit"><LogOut size={17} aria-hidden />Sign out</button>
            </form>
          </div>
        )}
      />
      <AdminContent>{children}</AdminContent>
    </div>
  );
}
