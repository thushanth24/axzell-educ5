import type { ReactNode } from "react";

export function PageHeading({ title, leading, children, className = "" }: {
  title: string; leading?: ReactNode; children?: ReactNode; className?: string;
}) {
  return <header className={`page-heading ${className}`} data-enter="">
    {leading}
    <h1>{title}</h1>
    {children}
  </header>;
}
