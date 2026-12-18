"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import {
  BarChart3, BellRing, CalendarDays, CheckCircle2, CheckSquare, ChevronDown,
  ClipboardList, Cpu, FileUp, FolderTree, LayoutDashboard, LibraryBig, Menu, Settings2, Sparkles,
  Users, Video, Wrench, X,
} from "lucide-react";
import Link, { useLinkStatus } from "next/link";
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
    label: "Workspace",
    items: [
      { href: "/admin/students", label: "Students", Icon: Users },
      { href: "/admin/class-recordings", label: "Class recordings", Icon: Video },
      { href: "/admin/quizzes", label: "Scholarship quizzes", Icon: ClipboardList },
    ],
  },
  {
    id: "content",
    label: "Questions",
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
    label: "Publishing",
    items: [
      { href: reviewPath, label: "Review and Approval", Icon: CheckSquare },
      { href: builderPath, label: "Daily Quiz Builder", Icon: Wrench },
      { href: calendarPath, label: "Quiz Calendar", Icon: CalendarDays },
      { href: publishedPath, label: "Published Quizzes", Icon: CheckCircle2 },
    ],
  },
  {
    id: "monitoring",
    label: "Reports & Settings",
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

function NavigationStatus() {
  const { pending } = useLinkStatus();
  return <span className="admin-nav-status" data-pending={pending} aria-hidden />;
}

function AdminNavigation({ onCurrentPage }: { onCurrentPage: () => void }) {
  const path = usePathname();
  const activeCategory = findCategoryForPath(path);
  const [selection, setSelection] = useState<{ path: string; id: string | null } | null>(null);
  const openCategory = selection?.path === path ? selection.id : activeCategory;

  return (
    <nav
      className="admin-nav"
      aria-label="Admin workspace"
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !openCategory) return;
        event.preventDefault();
        event.currentTarget.querySelector<HTMLButtonElement>('[aria-expanded="true"]')?.focus();
        setSelection({ path, id: null });
      }}
    >
      <Link
        className="admin-nav-tab"
        href="/admin"
        scroll={false}
        aria-current={path === "/admin" ? "page" : undefined}
        onNavigate={path === "/admin" ? onCurrentPage : undefined}
      >
        <LayoutDashboard size={18} aria-hidden />
        Overview
        <NavigationStatus />
      </Link>
      {categories.map(({ id, label, items }) => (
        <div key={id} className="admin-nav-group">
          <button
            type="button"
            className="admin-nav-tab"
            aria-expanded={openCategory === id}
            aria-controls={`admin-nav-panel-${id}`}
            data-active={activeCategory === id}
            onClick={() => setSelection({ path, id: openCategory === id ? null : id })}
          >
            <span>{label}</span>
            <ChevronDown size={15} aria-hidden className="admin-nav-chevron" />
          </button>
          <div
            id={`admin-nav-panel-${id}`}
            className="admin-nav-items"
            role="group"
            aria-label={label}
            hidden={openCategory !== id}
          >
            {items.map(({ href, label, Icon }) => (
              <Link
                key={href}
                href={href}
                scroll={false}
                aria-current={isRouteActive(path, href) ? "page" : undefined}
                onNavigate={path === href ? onCurrentPage : undefined}
              >
                <Icon size={16} aria-hidden />
                <span>{label}</span>
                <NavigationStatus />
              </Link>
            ))}
          </div>
        </div>
      ))}
    </nav>
  );
}

export function AdminSidebar({ brand, actions }: { brand: ReactNode; actions: ReactNode }) {
  const path = usePathname();
  const [openPath, setOpenPath] = useState<string | null>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const open = openPath === path;

  if (openPath !== null && openPath !== path) setOpenPath(null);

  useEffect(() => {
    if (open) closeButton.current?.focus();
  }, [open]);

  function close() {
    setOpenPath(null);
    menuButton.current?.focus();
  }

  return (
    <>
      <header className="admin-mobile-bar">
        <button
          ref={menuButton}
          type="button"
          aria-expanded={open}
          aria-controls="admin-sidebar"
          onClick={() => setOpenPath(path)}
        >
          <Menu size={20} aria-hidden /> Menu
        </button>
        <span>Administration</span>
      </header>
      {open && <button type="button" className="admin-sidebar-backdrop" aria-label="Close sidebar" tabIndex={-1} onClick={close} />}
      <aside
        id="admin-sidebar"
        className="admin-sidebar"
        data-open={open}
        onBlur={(event) => {
          if (open && event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpenPath(null);
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape" && open && !event.defaultPrevented) close();
        }}
      >
        <div className="admin-sidebar-heading">
          {brand}
          <button ref={closeButton} className="admin-sidebar-close" type="button" aria-label="Close sidebar" onClick={close}>
            <X size={20} aria-hidden />
          </button>
        </div>
        <AdminNavigation onCurrentPage={() => { if (open) close(); }} />
        {actions}
      </aside>
    </>
  );
}

export function AdminContent({ children }: { children: ReactNode }) {
  const path = usePathname();
  const content = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    if (!window.location.hash && content.current) content.current.scrollTop = 0;
  }, [path]);

  return (
    <main ref={content} id="admin-main" className="admin-content-scroll" tabIndex={-1}>
      <div className="admin-content">{children}</div>
    </main>
  );
}
