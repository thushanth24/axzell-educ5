import { BookOpenText, type LucideIcon } from "lucide-react";
import Image from "next/image";
import type { ReactNode } from "react";

export type PortalHeroTone = "default" | "math" | "tamil" | "environment" | "reasoning";

export function PortalHero({
  title,
  intro,
  children,
  icon: Icon = BookOpenText,
  backgroundImage = "/images/hero-resources.jpg",
  tone = "default",
}: {
  title: string;
  intro: string;
  children?: ReactNode;
  icon?: LucideIcon;
  backgroundImage?: string;
  tone?: PortalHeroTone;
}) {
  return (
    <section className="portal-hero" data-tone={tone === "default" ? undefined : tone}>
      <div className="portal-hero-media" aria-hidden="true">
        <Image
          src={backgroundImage}
          alt=""
          fill
          sizes="100vw"
          className="portal-hero-bg-img"
          priority
        />
        <span className="portal-hero-scrim" />
      </div>
      <div className="shell portal-hero-inner">
        <div className="portal-hero-copy" data-enter="">
          {children}
          <h1>{title}</h1>
          <p>{intro}</p>
        </div>
        <div className="portal-hero-emblem" aria-hidden="true" data-enter="emblem">
          <Icon strokeWidth={1.6} />
        </div>
      </div>
    </section>
  );
}
