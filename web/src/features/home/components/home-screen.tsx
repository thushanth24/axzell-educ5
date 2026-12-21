import { ArrowRight, ArrowUpRight, BookOpenCheck, ChartNoAxesColumnIncreasing, MessageCircle, UserRound, Video } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { PageContainer } from "@/components/layout/page-container";
import { WhatsAppGroups } from "@/components/ui/whatsapp-groups";
import { gradePath } from "@/constants/grades";
import { ta } from "@/constants/tamil";
import type { GradeLevel } from "@/types/education";

const dashboardLinks = [
  { href: "/dashboard/recordings", title: ta.classRecordings, icon: Video },
  { href: "/dashboard/results", title: ta.pastResults, icon: ChartNoAxesColumnIncreasing },
  { href: "#whatsapp-groups-title", title: "WhatsApp groups", icon: MessageCircle },
  { href: "/dashboard/account", title: ta.account, icon: UserRound },
];

export function HomeScreen({ grade }: { grade: GradeLevel }) {
  return (
    <PageContainer className="member-home">
      <section className="member-hero" aria-labelledby="member-title">
        <div className="member-hero-copy">
          <h1 id="member-title">Student dashboard</h1>
          <p>Start or resume today’s Grade {grade} quiz.</p>
        </div>
        <div className="member-photo">
          <Image src="/images/axzell-study-room.webp" alt="Students learning together" fill sizes="(max-width: 760px) 90vw, 50vw" priority />
        </div>
      </section>

      <section aria-labelledby="member-grades-title">
        <div className="member-section-heading"><h2 id="member-grades-title">Daily quiz</h2></div>
        <Link href={gradePath(grade)} className={`member-grade member-grade-${grade}`}>
          <span className="member-grade-icon"><BookOpenCheck size={24} aria-hidden="true" /></span>
          <span className="member-grade-text"><strong>Grade {grade}</strong><span>View today’s quiz</span></span>
          <ArrowUpRight size={21} aria-hidden="true" />
        </Link>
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
      <WhatsAppGroups grade={grade} />
    </PageContainer>
  );
}
