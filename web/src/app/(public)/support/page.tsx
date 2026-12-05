import type { Metadata } from "next";
import { AppInformationPage } from "@/components/layout/app-information-page";

export const metadata: Metadata = { title: "செயலி உதவி" };

export default function SupportPage() {
  return <AppInformationPage />;
}
