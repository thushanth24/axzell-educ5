import { ArrowRight, ArrowUpRight, Calculator, KeyRound, ListChecks } from "lucide-react";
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
      <PortalHero
        title={ta.practiceHub}
        intro={ta.practiceHubIntro}
        icon={ListChecks}
        backgroundImage="/images/hero-practice.jpg"
      />
      <PageContainer className="portal-content practice-hub-page">
        <section aria-labelledby="practice-grades">
          <div className="section-heading" data-reveal="">
            <h2 id="practice-grades">{ta.pickGrade}</h2>
          </div>
          <div className="grade-grid" data-reveal-items="">
            {GRADE_OPTIONS.map((grade) => (
              <GradeCard key={grade} grade={grade} />
            ))}
          </div>
          <article className="panel daily-math-card" data-reveal="">
            <div className="daily-math-body">
              <div className="daily-math-badges">
                <span className="daily-math-icon" aria-hidden="true">
                  <Calculator size={20} />
                </span>
                <span className="account-badge">
                  <KeyRound size={14} aria-hidden="true" />
                  {math.schoolAccountRequired}
                </span>
              </div>
              <h3>{math.title}</h3>
              <p>{math.intro}</p>
            </div>
            <div className="daily-math-actions">
              <Link className="button primary" href="/math">
                <span>{math.signIn}</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link className="text-link" href="/resources/math">
                {math.freeMathLesson}
                <ArrowUpRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </article>
        </section>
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
