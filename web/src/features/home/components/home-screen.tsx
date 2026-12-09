import { ArrowRight, ArrowUpRight, BookOpenCheck, Sparkles } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { PageContainer } from "@/components/layout/page-container";
import { WhatsAppGroups } from "@/components/ui/whatsapp-groups";
import { SignOut } from "@/features/auth/sign-out";

export function HomeScreen() {
  return <PageContainer className="member-home">
    <div className="member-top"><span><Sparkles size={16} aria-hidden="true" /> AXZELL LEARNING</span><SignOut /></div>
    <section className="member-hero" aria-labelledby="member-title">
      <div className="member-hero-copy">
        <p className="member-label">A little practice every day</p>
        <h1 id="member-title">Learn a little.<br />Grow every day.</h1>
        <p>Build confidence with daily practice. Choose your grade to get started.</p>
        <a className="button primary" href="#choose-grade">Start practising <ArrowRight size={18} aria-hidden="true" /></a>
      </div>
      <div className="member-photo"><Image src="/images/axzell-study-room.webp" alt="Students learning together" fill sizes="(max-width: 760px) 100vw, 50vw" priority /></div>
    </section>
    <section className="member-grades" id="choose-grade" aria-labelledby="member-grades-title">
      <div className="member-section-heading"><div><p className="member-label">YOUR PRACTICE</p><h2 id="member-grades-title">Choose your grade</h2></div><p>Each grade has one daily quiz.</p></div>
      <div className="member-grade-grid">
        {[4, 5].map((grade) => <Link key={grade} href={`/grade-${grade}`} className={`member-grade member-grade-${grade}`}>
          <span className="member-grade-icon"><BookOpenCheck size={24} aria-hidden="true" /></span>
          <span className="member-grade-text"><small>Daily practice</small><strong>Grade {grade}</strong><span>See today&apos;s questions</span></span>
          <ArrowUpRight size={21} aria-hidden="true" />
        </Link>)}
      </div>
    </section>
    <WhatsAppGroups />
  </PageContainer>;
}
