import type { Metadata } from "next";
import { Calculator } from "lucide-react";
import { PortalHero } from "@/components/layout/portal-hero";
import { MathScreen } from "@/features/daily-math/math-screen";
import { math } from "@math/tamil";

export const metadata: Metadata = { title: math.title, robots: { index: false, follow: false } };

export default function DailyMathPage() {
  return <>
    <PortalHero title={math.title} intro={math.intro} icon={Calculator} />
    <MathScreen />
  </>;
}
