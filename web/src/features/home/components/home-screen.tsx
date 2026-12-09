import { ArrowRight, ArrowUpRight, BookOpenCheck, ChartNoAxesColumnIncreasing, MessageCircle, UserRound } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { PageContainer } from "@/components/layout/page-container";
import { WhatsAppGroups } from "@/components/ui/whatsapp-groups";
import { GRADE_OPTIONS, gradePath } from "@/constants/grades";

const dashboardLinks = [
  { href: "/dashboard/results", title: "Past results", icon: ChartNoAxesColumnIncreasing },
  { href: "#whatsapp-groups-title", title: "WhatsApp groups", icon: MessageCircle },
  { href: "/dashboard/account", title: "Your account", icon: UserRound },
];

export function HomeScreen() {
  return (
    <PageContainer className="member-home">
      <section className="member-hero" aria-labelledby="member-title">
        <div className="member-hero-copy">
          <h1 id="member-title">Student dashboard</h1>
          <p>Choose your grade to start or resume today’s quiz.</p>
        </div>
        <div className="member-photo">
          <Image src="/images/axzell-study-room.webp" alt="Students learning together" fill sizes="(max-width: 760px) 90vw, 50vw" priority />
        </div>
      </section>

      <section aria-labelledby="member-grades-title">
        <div className="member-section-heading"><h2 id="member-grades-title">Daily quizzes</h2></div>
        <div className="member-grade-grid">
          {GRADE_OPTIONS.map(grade => (
            <Link key={grade} href={gradePath(grade)} className={`member-grade member-grade-${grade}`}>
              <span className="member-grade-icon"><BookOpenCheck size={24} aria-hidden="true" /></span>
              <span className="member-grade-text"><strong>Grade {grade}</strong><span>View today’s quiz</span></span>
              <ArrowUpRight size={21} aria-hidden="true" />
            </Link>
          ))}
        </div>
      </section>

      <nav className="member-shortcuts" aria-label="Dashboard shortcuts">
        {dashboardLinks.map(({ href, title, icon: Icon }) => (
          <Link className="panel member-shortcut" key={href} href={href}>
            <Icon size={21} aria-hidden="true" />
            <span>{title}</span>
            <ArrowRight size={17} aria-hidden="true" />
          </Link>
        ))}
      </nav>
      <WhatsAppGroups />
    </PageContainer>
  );
}
