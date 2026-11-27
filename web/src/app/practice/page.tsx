import { ArrowUpRight, ListChecks } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageContainer } from "@/components/layout/page-container";
import { PortalHero } from "@/components/layout/portal-hero";
import { GradeCard } from "@/components/ui/grade-card";
import { GRADE_OPTIONS } from "@/constants/grades";
import { ta } from "@/constants/tamil";
import { PracticeSteps } from "@/features/home/components/practice-steps";
import { math } from "@math/tamil";

export const metadata: Metadata = { title: ta.practiceHub, description: ta.practiceHubIntro };

export default function PracticeHub() {
  return (
    <>
      <PortalHero title={ta.practiceHub} intro={ta.practiceHubIntro} icon={ListChecks} />
      <PageContainer className="portal-content">
        <section aria-labelledby="practice-grades">
          <div className="section-heading" data-reveal="">
            <h2 id="practice-grades">{ta.pickGrade}</h2>
          </div>
          <div className="grade-grid" data-reveal-items="">
            {GRADE_OPTIONS.map((grade) => (
              <GradeCard key={grade} grade={grade} />
            ))}
          </div>
        </section>
      <div className="portal-next"><Link className="button primary" href="/math">{math.title}</Link></div>
        <PracticeSteps />
        <div className="portal-next" data-reveal="">
          <Link className="button primary" href="/resources">
            {ta.exploreResources}
            <ArrowUpRight size={17} aria-hidden="true" />
          </Link>
        </div>
      </PageContainer>
    </>
  );
}
