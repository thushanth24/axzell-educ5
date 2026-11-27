import { ArrowUpRight, BookOpen, CalendarCheck, CircleCheck } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PageContainer } from "@/components/layout/page-container";
import { TeacherIntroduction } from "@/components/ui/teacher-introduction";
import { academy } from "@/constants/academy";
import { ta } from "@/constants/tamil";

export const metadata: Metadata = { title: ta.about };

const approachIcons = [CalendarCheck, BookOpen, CircleCheck];

export default function AboutPage() {
  return (
    <PageContainer className="subpage about-page">
      <section className="about-hero">
        <div className="about-copy" data-enter="">
          <p className="hero-label">{ta.about}</p>
          <h1 lang={academy.name === ta.brand ? "en" : undefined}>{academy.name}</h1>
          <p>{ta.aboutIntro}</p>
          <Link className="button primary" href="/practice">
            {ta.practiceHub}
            <ArrowUpRight size={17} aria-hidden="true" />
          </Link>
        </div>
        <div className="about-brand">
          <Image src={academy.logoLockup} alt="" width={500} height={658} unoptimized data-enter="photo" />
        </div>
      </section>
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
    </PageContainer>
  );
}
