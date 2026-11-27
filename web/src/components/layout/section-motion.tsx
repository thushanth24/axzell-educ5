"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

export function SectionMotion() {
  const pathname = usePathname();

  useEffect(() => {
    if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const targets = document.querySelectorAll("[data-reveal], [data-reveal-items] > *");
    const observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        target.setAttribute("data-revealed", "");
      }
    }, { rootMargin: "0px 0px -16px" });

    for (const target of targets) {
      if (!target.hasAttribute("data-revealed")) observer.observe(target);
    }

    return () => observer.disconnect();
  }, [pathname]);

  return null;
}
