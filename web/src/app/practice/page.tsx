import { ListChecks } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageContainer } from "@/components/layout/page-container";
import { PortalHero } from "@/components/layout/portal-hero";
import { GradeCard } from "@/components/ui/grade-card";
import { GRADE_OPTIONS } from "@/constants/grades";
import { ta } from "@/constants/tamil";
import { PracticeSteps } from "@/features/home/components/practice-steps";

export const metadata: Metadata = { title: ta.practiceHub, description: ta.practiceHubIntro };

export default function PracticeHub() {
  return <>
    <PortalHero title={ta.practiceHub} intro={ta.practiceHubIntro} icon={ListChecks} />
    <PageContainer className="portal-content">
      <section aria-labelledby="practice-grades">
        <div className="section-heading"><h2 id="practice-grades">{ta.pickGrade}</h2></div>
        <div className="grade-grid">{GRADE_OPTIONS.map((grade) => <GradeCard key={grade} grade={grade} />)}</div>
      </section>
      <PracticeSteps />
      <div className="portal-next"><Link className="button primary" href="/resources">{ta.exploreResources}</Link></div>
    </PageContainer>
  </>;
}
