import type { Metadata } from "next";
import { AppInformationPage } from "@/components/layout/app-information-page";

export const metadata: Metadata = { title: "தனியுரிமைக் கொள்கை" };

export default function PrivacyPage() {
  return <AppInformationPage privacy />;
}
