import type { ReactNode } from "react";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { SectionMotion } from "@/components/layout/section-motion";
import { academy } from "@/constants/academy";
import { ta } from "@/constants/tamil";

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <a className="skip-link" href="#main-content">{ta.skip}</a>
      <Header name={academy.name} logo={academy.logo} />
      <main id="main-content">{children}</main>
      <Footer name={academy.name} logo={academy.logo} />
      <SectionMotion />
    </>
  );
}
