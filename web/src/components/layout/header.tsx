"use client";

import { BookOpen, ChevronRight, ClipboardList, House, Info, Map, Menu, Play, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { isSiteSectionActive, siteLinks } from "@/constants/site-navigation";
import { ta } from "@/constants/tamil";
import { Brand, type BrandProps } from "./brand";

const navigationIcons = {
  "/": House,
  "/practice": ClipboardList,
  "/resources": BookOpen,
  "/guide": Map,
  "/about": Info,
};

export function Header({ name, logo }: BrandProps) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const inQuiz = /^\/quiz\/[45]$/.test(path);
  const close = () => setOpen(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      <header
        className="site-header"
        data-quiz={inQuiz || undefined}
        data-scrolled={scrolled || undefined}
        onKeyDown={(event) => {
          if (event.key !== "Escape" || !open) return;
          close();
          menuButton.current?.focus();
        }}
      >
        <div className="shell header-inner">
          <Brand name={name} logo={logo} onClick={close} />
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
            aria-label={ta.navigation}
            id="site-navigation"
            className={open ? "site-nav is-open" : "site-nav"}
          >
            {siteLinks.map(([href, label]) => {
              const active = isSiteSectionActive(path, href);
              const Icon = navigationIcons[href];
              return (
                <Link
                  href={href}
                  key={href}
                  onClick={close}
                  className={active ? "active" : undefined}
                  aria-current={path === href ? "page" : undefined}
                >
                  <Icon className="mobile-nav-icon" size={19} aria-hidden="true" />
                  <span>{label}</span>
                  <ChevronRight className="mobile-nav-chevron" size={16} aria-hidden="true" />
                </Link>
              );
            })}
          </nav>
          {!inQuiz && path !== "/practice" && (
            <Link href="/practice" className="button primary header-practice">
              <Play size={14} fill="currentColor" aria-hidden="true" />
              {ta.today}
            </Link>
          )}
        </div>
      </header>
      {open && <div className="mobile-nav-backdrop" aria-hidden="true" onClick={close} />}
    </>
  );
}
