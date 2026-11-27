import type { Metadata } from "next";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { SectionMotion } from "@/components/layout/section-motion";
import { academy } from "@/constants/academy";
import { ta } from "@/constants/tamil";
import "./globals.css";
import "../styles/motion.css";

export const metadata: Metadata = {
  title: { default: `${academy.name} · ${ta.tagline}`, template: `%s · ${academy.name}` },
  description: ta.metadata,
  openGraph: { locale: "ta_LK", type: "website", siteName: academy.name, description: ta.metadata },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ta-LK" data-scroll-behavior="smooth">
      <body>
        <a className="skip-link" href="#main-content">{ta.skip}</a>
        <Header name={academy.name} logo={academy.logo} />
        <main id="main-content">{children}</main>
        <Footer name={academy.name} logo={academy.logo} />
        <SectionMotion />
      </body>
    </html>
  );
}
