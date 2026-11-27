import Image from "next/image";
import type { ReactNode } from "react";

export function PageHeading({
  title,
  leading,
  children,
  className = "",
  backgroundImage,
}: {
  title: string;
  leading?: ReactNode;
  children?: ReactNode;
  className?: string;
  backgroundImage?: string;
}) {
  return (
    <header className={`page-heading ${className}`} data-enter="">
      {backgroundImage && (
        <div className="heading-bg-media" aria-hidden="true">
          <Image
            src={backgroundImage}
            alt=""
            fill
            sizes="(max-width: 720px) 100vw, 1100px"
            className="heading-bg-img"
            priority
          />
          <span className="heading-bg-scrim" />
        </div>
      )}
      {leading}
      <h1>{title}</h1>
      {children}
    </header>
  );
}
