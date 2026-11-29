"use client";

import { useState } from "react";
import {
  BarChart3, BellRing, Calculator, CalendarDays, CheckCircle2, CheckSquare, ChevronDown,
  ClipboardList, Cpu, FileUp, FolderTree, LayoutDashboard, LibraryBig, Settings2, Sparkles,
  UsersRound, Wrench,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  alertsPath, analyticsPath, bankPath, builderPath, calendarPath, generatorPath,
  importPath, publishedPath, reviewPath, settingsPath, taxonomyPath, templatesPath,
} from "./bank-model";

type NavItem = {
  href: string;
  label: string;
  Icon: typeof LayoutDashboard;
};

type NavCategory = {
  id: string;
  label: string;
  items: NavItem[];
};

const categories: NavCategory[] = [
  {
    id: "workspace",
    label: "Workspace & Students",
    items: [
      { href: "/admin/students", label: "Students", Icon: UsersRound },
      { href: "/admin/quizzes", label: "Scholarship quizzes", Icon: ClipboardList },
      { href: "/admin/mathematics", label: "Daily Mathematics", Icon: Calculator },
    ],
  },
  {
    id: "content",
    label: "Content & Authoring",
    items: [
      { href: bankPath, label: "Question Bank", Icon: LibraryBig },
      { href: importPath, label: "Bulk Import", Icon: FileUp },
      { href: generatorPath, label: "Question Generator", Icon: Sparkles },
      { href: templatesPath, label: "Question Templates", Icon: Cpu },
      { href: taxonomyPath, label: "Categories and Topics", Icon: FolderTree },
    ],
  },
  {
    id: "publishing",
    label: "Review & Publishing",
    items: [
      { href: reviewPath, label: "Review and Approval", Icon: CheckSquare },
      { href: builderPath, label: "Daily Quiz Builder", Icon: Wrench },
      { href: calendarPath, label: "Quiz Calendar", Icon: CalendarDays },
      { href: publishedPath, label: "Published Quizzes", Icon: CheckCircle2 },
    ],
  },
  {
    id: "monitoring",
    label: "Monitoring & Settings",
    items: [
      { href: alertsPath, label: "Notifications and Alerts", Icon: BellRing },
      { href: analyticsPath, label: "Question Analytics", Icon: BarChart3 },
      { href: settingsPath, label: "Quiz Generation Settings", Icon: Settings2 },
    ],
  },
];

function isRouteActive(path: string, href: string) {
  return path === href || (href !== "/admin" && path.startsWith(`${href}/`));
}

function findCategoryForPath(path: string): string | null {
  const match = categories.find((cat) => cat.items.some((item) => isRouteActive(path, item.href)));
  return match?.id ?? null;
}

export function AdminNavigation() {
  const path = usePathname();
  const activeCategory = findCategoryForPath(path);
  const [userSelection, setUserSelection] = useState<{ path: string; id: string | null } | null>(null);

  const openCategoryId =
    userSelection && userSelection.path === path ? userSelection.id : activeCategory;

  function toggleCategory(id: string) {
    setUserSelection({ path, id: openCategoryId === id ? null : id });
  }

  return (
    <nav className="admin-nav" aria-label="Admin workspace">
      <Link href="/admin" aria-current={path === "/admin" ? "page" : undefined}>
        <LayoutDashboard size={19} aria-hidden />
        Overview
      </Link>

      {categories.map((category) => {
        const isOpen = openCategoryId === category.id;
        const hasActiveChild = category.items.some((item) => isRouteActive(path, item.href));
        const panelId = `admin-nav-panel-${category.id}`;
        return (
          <div key={category.id} className="admin-nav-group" data-open={isOpen}>
            <button
              type="button"
              className="admin-nav-toggle"
              aria-expanded={isOpen}
              aria-controls={panelId}
              data-active={hasActiveChild}
              onClick={() => toggleCategory(category.id)}
            >
              <span>{category.label}</span>
              <ChevronDown size={16} aria-hidden className="admin-nav-chevron" />
            </button>
            {isOpen && (
              <div id={panelId} className="admin-nav-items" role="group" aria-label={category.label}>
                {category.items.map(({ href, label, Icon }) => {
                  const active = isRouteActive(path, href);
                  return (
                    <Link key={href} href={href} aria-current={active ? "page" : undefined}>
                      <Icon size={18} aria-hidden />
                      {label}
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </nav>
  );
}
