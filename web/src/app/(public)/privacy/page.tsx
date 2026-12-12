import type { Metadata } from "next";
import { AppInformationPage } from "@/components/layout/app-information-page";
import { ta } from "@/constants/tamil";

export const metadata: Metadata = { title: ta.privacy };

export default function PrivacyPage() {
  return <AppInformationPage privacy />;
}
