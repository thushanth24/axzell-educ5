"use client";

import { Calculator, CheckSquare, ClipboardList, Cpu, FileUp, FolderTree, LayoutDashboard, LibraryBig, Sparkles, UsersRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { bankPath, generatorPath, importPath, reviewPath, taxonomyPath, templatesPath } from "./bank-model";

const links = [
  { href: "/admin", label: "Overview", Icon: LayoutDashboard },
  { href: "/admin/students", label: "Students", Icon: UsersRound },
  { href: "/admin/quizzes", label: "Scholarship quizzes", Icon: ClipboardList },
  { href: "/admin/mathematics", label: "Daily Mathematics", Icon: Calculator },
];

const contentLinks = [
  { href: bankPath, label: "Question Bank", Icon: LibraryBig },
  { href: importPath, label: "Bulk Import", Icon: FileUp },
  { href: generatorPath, label: "Question Generator", Icon: Sparkles },
  { href: templatesPath, label: "Question Templates", Icon: Cpu },
  { href: reviewPath, label: "Review and Approval", Icon: CheckSquare },
  { href: taxonomyPath, label: "Categories and Topics", Icon: FolderTree },
];

export function AdminNavigation() {
  const path = usePathname();
  const renderLinks = (group: typeof links) => group.map(({ href, label, Icon }) => {
    const active = path === href || (href !== "/admin" && path.startsWith(`${href}/`));
    return <Link key={href} href={href} aria-current={active ? "page" : undefined}><Icon size={19} aria-hidden />{label}</Link>;
  });
  return (
    <nav className="admin-nav" aria-label="Admin workspace">
      {renderLinks(links)}
      <div className="admin-nav-group" role="group" aria-label="Content Management">
        <span className="admin-nav-label" aria-hidden>Content Management</span>
        {renderLinks(contentLinks)}
      </div>
    </nav>
  );
}
