import type { Metadata } from "next";
import { BookOpen, CalendarCheck, CircleCheck } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { PageContainer } from "@/components/layout/page-container";
import { TeacherIntroduction } from "@/components/ui/teacher-introduction";
import { academy } from "@/constants/academy";
import { ta } from "@/constants/tamil";

export const metadata: Metadata = { title: ta.about };

const approachIcons = [CalendarCheck, BookOpen, CircleCheck];

export default function AboutPage() {
  return <PageContainer className="subpage about-page">
    <section className="about-hero">
      <div className="about-copy">
        <p className="hero-label">{ta.about}</p>
        <h1 lang={academy.name === ta.brand ? "en" : undefined}>{academy.name}</h1>
        <p>{ta.aboutIntro}</p>
        <Link className="button primary" href="/practice">{ta.practiceHub}</Link>
      </div>
      <div className="about-brand">
        <Image src={academy.logoLockup} alt="" width={500} height={658} unoptimized />
      </div>
    </section>
    <section className="about-approach" aria-labelledby="approach-title">
      <div className="section-heading"><h2 id="approach-title">{ta.focusAreas}</h2></div>
      <div className="approach-grid">
        {ta.approachItems.map((item, index) => {
          const Icon = approachIcons[index];
          return <article key={item}>
            <span className="step-icon"><Icon size={23} aria-hidden="true" /></span>
            <h3>{item}</h3><p>{ta.approachDetails[index]}</p>
          </article>;
        })}
      </div>
    </section>
    <section className="portal-next about-links" aria-label={ta.quickLinks}>
      <Link className="button secondary" href="/resources">{ta.exploreResources}</Link>
      <Link className="button secondary" href="/guide">{ta.familyGuide}</Link>
    </section>
    <TeacherIntroduction />
  </PageContainer>;
}
