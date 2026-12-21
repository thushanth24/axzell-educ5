"use client";

import { ArrowRight, ChartNoAxesColumnIncreasing, ChevronRight, House, Info, LayoutDashboard, LogIn, Menu, UserRound, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { isSiteSectionActive, siteLinks } from "@/constants/site-navigation";
import { ta } from "@/constants/tamil";
import { Brand, type BrandProps } from "./brand";

const navigationIcons = {
  "/": House,
  "/login": LogIn,
  "/about": Info,
  "/dashboard": LayoutDashboard,
  "/dashboard/results": ChartNoAxesColumnIncreasing,
  "/dashboard/account": UserRound,
};

const studentLinks = [
  ["/dashboard", "Dashboard"],
  ["/dashboard/results", ta.results],
  ["/dashboard/account", ta.account],
] as const;

export function Header({ name, logo }: BrandProps) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const inQuiz = /^\/quiz\/[45]$/.test(path);
  const inStudentArea = /^\/(dashboard|grade-[45]|quiz)(\/|$)/.test(path);
  const close = () => setOpen(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    function onEscape(event: KeyboardEvent) {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      setOpen(false);
      menuButton.current?.focus();
    }
    window.addEventListener("keydown", onEscape);
    return () => window.removeEventListener("keydown", onEscape);
  }, [open]);

  return (
    <>
      <header
        className="site-header"
        data-quiz={inQuiz || undefined}
        data-student={inStudentArea || undefined}
        data-scrolled={scrolled || undefined}
      >
        <div className="shell header-inner">
          <Brand name={name} logo={logo} onClick={close} />
          {!inStudentArea && (
            <Link className="mobile-login-link" href="/login" onClick={close} aria-current={path === "/login" ? "page" : undefined}>
              {ta.signIn}
            </Link>
          )}
          <button
            ref={menuButton}
            className="menu-toggle"
            type="button"
            aria-label={ta.menu}
            aria-expanded={open}
            aria-controls="site-navigation"
            onClick={() => setOpen((current) => !current)}
          >
            {open ? <X aria-hidden="true" size={20} /> : <Menu aria-hidden="true" size={20} />}
          </button>
          <nav
            aria-label={inStudentArea ? "Student navigation" : ta.navigation}
            id="site-navigation"
            className={open ? "site-nav is-open" : "site-nav"}
          >
            {(inStudentArea ? studentLinks : siteLinks).map(([href, label]) => {
              const active = href === "/dashboard"
                ? path === href || /^\/(grade-[45]|quiz)(\/|$)/.test(path)
                : isSiteSectionActive(path, href);
              const isLogin = href === "/login";
              const Icon = navigationIcons[href];
              return (
                <Link
                  href={href}
                  key={href}
                  onClick={close}
                  lang="en"
                  className={isLogin ? "site-nav-login" : active ? "active" : undefined}
                  aria-current={path === href ? "page" : undefined}
                >
                  <Icon className="mobile-nav-icon" size={19} aria-hidden="true" />
                  <span>{label}</span>
                  {isLogin ? <ArrowRight size={19} aria-hidden="true" />
                    : <ChevronRight className="mobile-nav-chevron" size={16} aria-hidden="true" />}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>
      {open && <div className="mobile-nav-backdrop" aria-hidden="true" onClick={close} />}
    </>
  );
}
