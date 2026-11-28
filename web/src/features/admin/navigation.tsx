"use client";

import { Calculator, ClipboardList, LayoutDashboard, UsersRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/admin", label: "Overview", Icon: LayoutDashboard },
  { href: "/admin/students", label: "Students", Icon: UsersRound },
  { href: "/admin/quizzes", label: "Scholarship quizzes", Icon: ClipboardList },
  { href: "/admin/mathematics", label: "Daily Mathematics", Icon: Calculator },
];

export function AdminNavigation() {
  const path = usePathname();
  return (
    <nav className="admin-nav" aria-label="Admin workspace">
      {links.map(({ href, label, Icon }) => {
        const active = path === href || (href !== "/admin" && path.startsWith(`${href}/`));
        return <Link key={href} href={href} aria-current={active ? "page" : undefined}><Icon size={19} aria-hidden />{label}</Link>;
      })}
    </nav>
  );
}
