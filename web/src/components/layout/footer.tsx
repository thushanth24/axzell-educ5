import { ArrowRight, CircleCheck, Languages, ListChecks } from "lucide-react";
import Link from "next/link";
import { GRADE_OPTIONS, gradePath } from "@/constants/grades";
import { ta } from "@/constants/tamil";
import { Brand, type BrandProps } from "./brand";

export function Footer({ name, logo }: BrandProps) {
  return (
    <footer className="site-footer">
      <div className="shell footer-inner" data-reveal="">
        <div className="footer-brand">
          <Brand name={name} logo={logo} />
          <p>{ta.heroIntro}</p>
          <div className="footer-badges" aria-hidden="true">
            <span className="footer-pill">
              <Languages size={14} />
              {ta.tamilMedium}
            </span>
            <span className="footer-pill">
              <ListChecks size={14} />
              {ta.dailyTwenty}
            </span>
            <span className="footer-pill">
              <CircleCheck size={14} />
              {ta.free}
            </span>
          </div>
        </div>
        <nav className="footer-links" aria-label={ta.footerNav}>
          <div>
            <p>{ta.quickLinks}</p>
            <Link href="/">
              <ArrowRight size={13} aria-hidden="true" />
              {ta.home}
            </Link>
            <Link href="/about">
              <ArrowRight size={13} aria-hidden="true" />
              {ta.about}
            </Link>
          </div>
          <div>
            <p>{ta.gradeLinks}</p>
            <Link href="/practice">
              <ArrowRight size={13} aria-hidden="true" />
              {ta.practiceHub}
            </Link>
            {GRADE_OPTIONS.map((grade) => (
              <Link key={grade} href={gradePath(grade)}>
                <ArrowRight size={13} aria-hidden="true" />
                {ta.grade(grade)}
              </Link>
            ))}
          </div>
          <div>
            <p>{ta.resources}</p>
            <Link href="/resources">
              <ArrowRight size={13} aria-hidden="true" />
              {ta.resourceTopics}
            </Link>
            <Link href="/guide">
              <ArrowRight size={13} aria-hidden="true" />
              {ta.familyGuide}
            </Link>
          </div>
        </nav>
      </div>
      <div className="footer-bottom">
        <div className="shell footer-bottom-inner">
          <span>{name} · {ta.tagline}</span>
          <span>{ta.heroLabel}</span>
        </div>
      </div>
    </footer>
  );
}
