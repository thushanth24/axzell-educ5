import type { Metadata } from "next";
import { ChevronDown, HandHeart } from "lucide-react";
import Link from "next/link";
import { PageContainer } from "@/components/layout/page-container";
import { PortalHero } from "@/components/layout/portal-hero";
import { ta } from "@/constants/tamil";

export const metadata: Metadata = { title: ta.familyGuide, description: ta.homeFamilyCopy };

export default function FamilyGuide() {
  return <>
    <PortalHero title={ta.familyGuide} intro={ta.homeFamilyCopy} icon={HandHeart} />
    <PageContainer className="portal-content guide-page">
      <section aria-labelledby="routine-title">
        <div className="section-heading"><h2 id="routine-title">{ta.routineTitle}</h2></div>
        <ol className="routine-list">
          {ta.routine.map(([title, description]) => <li key={title}><h3>{title}</h3><p>{description}</p></li>)}
        </ol>
      </section>
      <section aria-labelledby="faq-title" className="faq-section">
        <div className="section-heading"><h2 id="faq-title">{ta.guideFaq}</h2></div>
        <div className="faq-list">
          {ta.guideQuestions.map(([question, answer]) => <details key={question}>
            <summary>{question}<ChevronDown size={20} aria-hidden="true" /></summary><p>{answer}</p>
          </details>)}
        </div>
      </section>
      <Link className="button primary" href="/practice">{ta.practiceHub}</Link>
    </PageContainer>
  </>;
}
