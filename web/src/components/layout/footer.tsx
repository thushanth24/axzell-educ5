import Link from "next/link";
import { GRADE_OPTIONS, gradePath } from "@/constants/grades";
import { ta } from "@/constants/tamil";
import { Brand, type BrandProps } from "./brand";

export function Footer({ name, logo }: BrandProps) {
  return <footer className="site-footer">
    <div className="shell footer-inner">
      <div className="footer-brand">
        <Brand name={name} logo={logo} />
        <p>{ta.heroIntro}</p>
      </div>
      <nav className="footer-links" aria-label={ta.footerNav}>
        <div>
          <p>{ta.quickLinks}</p>
          <Link href="/">{ta.home}</Link>
          <Link href="/about">{ta.about}</Link>
        </div>
        <div>
          <p>{ta.gradeLinks}</p>
          <Link href="/practice">{ta.practiceHub}</Link>
          {GRADE_OPTIONS.map((grade) => <Link key={grade} href={gradePath(grade)}>{ta.grade(grade)}</Link>)}
        </div>
        <div>
          <p>{ta.resources}</p>
          <Link href="/resources">{ta.resourceTopics}</Link>
          <Link href="/guide">{ta.familyGuide}</Link>
        </div>
      </nav>
    </div>
  </footer>;
}
