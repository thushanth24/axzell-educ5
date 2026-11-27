"use client";

import { Menu, Play, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { isSiteSectionActive, siteLinks } from "@/constants/site-navigation";
import { ta } from "@/constants/tamil";
import { Brand, type BrandProps } from "./brand";

export function Header({ name, logo }: BrandProps) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const inQuiz = /^\/quiz\/[45]$/.test(path);
  const close = () => setOpen(false);

  return <header className="site-header" onKeyDown={(event) => { if (event.key === "Escape") close(); }}>
    <div className="shell header-inner">
      <Brand name={name} logo={logo} onClick={close} />
      <button className="menu-toggle" type="button" aria-label={ta.menu} aria-expanded={open}
        aria-controls="site-navigation" onClick={() => setOpen((current) => !current)}>
        {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
      </button>
      <nav aria-label={ta.navigation} id="site-navigation" className={open ? "site-nav is-open" : "site-nav"}>
        {siteLinks.map(([href, label]) => {
          const active = isSiteSectionActive(path, href);
          return <Link href={href} key={href} onClick={close} className={active ? "active" : undefined}
            aria-current={path === href ? "page" : undefined}>{label}</Link>;
        })}
        {!inQuiz && path !== "/practice" && <Link href="/practice" onClick={close} className="button primary mobile-practice">
          <Play size={14} fill="currentColor" aria-hidden="true" />{ta.today}
        </Link>}
      </nav>
      {!inQuiz && path !== "/practice" && <Link href="/practice" className="button primary header-practice">
        <Play size={14} fill="currentColor" aria-hidden="true" />{ta.today}
      </Link>}
    </div>
  </header>;
}
