import type { Metadata } from "next";
import { academy } from "@/constants/academy";
import { ta } from "@/constants/tamil";
import "./globals.css";
import "../styles/motion.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://axzelledu.com"),
  title: { default: `${academy.name} · ${ta.tagline}`, template: `%s · ${academy.name}` },
  description: ta.metadata,
  openGraph: { locale: "ta_LK", type: "website", siteName: academy.name, description: ta.metadata },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return <html lang="en" data-scroll-behavior="smooth"><body>{children}</body></html>;
}
