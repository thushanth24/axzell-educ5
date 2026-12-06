import { ArrowUpRight, BookOpen, CalendarCheck, ChevronRight, CircleCheck, LifeBuoy, ShieldCheck, Sparkles } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageContainer } from "@/components/layout/page-container";
import { PortalHero } from "@/components/layout/portal-hero";
import { TeacherIntroduction } from "@/components/ui/teacher-introduction";
import { academy } from "@/constants/academy";
import { ta } from "@/constants/tamil";

export const metadata: Metadata = { title: ta.about };

const approachIcons = [CalendarCheck, BookOpen, CircleCheck];

export default function AboutPage() {
  return (
    <>
      <PortalHero
        title={academy.name}
        intro={ta.aboutIntro}
        icon={Sparkles}
        backgroundImage="/images/hero-guide.jpg"
      >
        <p className="portal-eyebrow">{ta.about}</p>
      </PortalHero>
      <PageContainer className="portal-content about-page">
        <section className="about-approach" aria-labelledby="approach-title">
          <div className="section-heading" data-reveal="">
            <h2 id="approach-title">{ta.focusAreas}</h2>
          </div>
          <div className="approach-grid" data-reveal-items="">
            {ta.approachItems.map((item, index) => {
              const Icon = approachIcons[index];
              return (
                <article key={item}>
                  <span className="step-icon">
                    <Icon size={23} aria-hidden="true" />
                  </span>
                  <h3>{item}</h3>
                  <p>{ta.approachDetails[index]}</p>
                </article>
              );
            })}
          </div>
        </section>
        <section className="portal-next about-links" aria-label={ta.quickLinks} data-reveal="">
          <Link className="button primary" href="/practice">
            {ta.practiceHub}
            <ArrowUpRight size={17} aria-hidden="true" />
          </Link>
          <Link className="button secondary" href="/resources">
            {ta.exploreResources}
            <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
          <Link className="button secondary" href="/guide">
            {ta.familyGuide}
            <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </section>
        <TeacherIntroduction />
        <section className="about-support" aria-labelledby="about-support-title" data-reveal="">
          <div className="section-heading">
            <h2 id="about-support-title" lang="en">{ta.support}</h2>
          </div>
          <div className="about-support-links">
            <Link href="/support" lang="en">
              <span className="about-support-icon"><LifeBuoy size={19} aria-hidden="true" /></span>
              <span>{ta.getHelp}</span>
              <ChevronRight size={17} aria-hidden="true" />
            </Link>
            <Link href="/privacy" lang="en">
              <span className="about-support-icon"><ShieldCheck size={19} aria-hidden="true" /></span>
              <span>{ta.privacy}</span>
              <ChevronRight size={17} aria-hidden="true" />
            </Link>
          </div>
        </section>
      </PageContainer>
    </>
  );
}
