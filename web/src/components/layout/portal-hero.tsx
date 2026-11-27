import { BookOpenText, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export function PortalHero({ title, intro, children, icon: Icon = BookOpenText }: {
  title: string;
  intro: string;
  children?: ReactNode;
  icon?: LucideIcon;
}) {
  return <section className="shell portal-hero">
    <div className="portal-hero-copy" data-enter="">
      {children}
      <h1>{title}</h1>
      <p>{intro}</p>
    </div>
    <div className="portal-hero-emblem" aria-hidden="true" data-enter="emblem"><Icon strokeWidth={1.25} /></div>
  </section>;
}
