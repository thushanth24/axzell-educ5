import type { Metadata } from "next";
import { ArrowUpRight, ChevronDown, HandHeart } from "lucide-react";
import Link from "next/link";
import { PageContainer } from "@/components/layout/page-container";
import { PortalHero } from "@/components/layout/portal-hero";
import { ta } from "@/constants/tamil";

export const metadata: Metadata = { title: ta.familyGuide, description: ta.homeFamilyCopy };

export default function FamilyGuide() {
  return (
    <>
      <PortalHero
        title={ta.familyGuide}
        intro={ta.homeFamilyCopy}
        icon={HandHeart}
        backgroundImage="/images/hero-guide.jpg"
      />
      <PageContainer className="portal-content guide-page">
        <section aria-labelledby="routine-title">
          <div className="section-heading" data-reveal="">
            <h2 id="routine-title">{ta.routineTitle}</h2>
          </div>
          <ol className="routine-list" data-reveal-items="">
            {ta.routine.map(([title, description]) => (
              <li key={title}>
                <h3>{title}</h3>
                <p>{description}</p>
              </li>
            ))}
          </ol>
        </section>
        <section aria-labelledby="faq-title" className="faq-section">
          <div className="section-heading" data-reveal="">
            <h2 id="faq-title">{ta.guideFaq}</h2>
          </div>
          <div className="faq-list" data-reveal-items="">
            {ta.guideQuestions.map(([question, answer]) => (
              <details key={question}>
                <summary>
                  <span>{question}</span>
                  <ChevronDown size={20} aria-hidden="true" />
                </summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </section>
        <Link className="button primary" href="/practice" data-reveal="">
          {ta.practiceHub}
          <ArrowUpRight size={17} aria-hidden="true" />
        </Link>
      </PageContainer>
    </>
  );
}
