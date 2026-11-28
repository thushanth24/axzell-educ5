import { ArrowRight, ArrowUpRight, HandHeart } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { PageContainer } from "@/components/layout/page-container";
import { GRADE_OPTIONS, gradePath } from "@/constants/grades";
import { ta } from "@/constants/tamil";
import { TopicGrid } from "@/features/resources/topic-grid";

export function HomeScreen() {
  return (
    <PageContainer className="home-page">
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-copy" data-enter="">
          <h1 id="hero-title">{ta.heroHeadline}</h1>
          <p className="hero-description">{ta.heroIntro}</p>
          <div className="hero-grade-actions" id="grades" aria-label={ta.pickGrade} role="group">
            {GRADE_OPTIONS.map((grade) => (
              <Link className={grade === 4 ? "button primary" : "button secondary"} href={gradePath(grade)} key={grade}>
                {ta.grade(grade)}
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            ))}
          </div>
        </div>
        <div className="hero-photo" data-enter="photo">
          <Image
            src="/images/axzell-study-room.webp"
            alt={ta.studyPhoto}
            fill
            sizes="(max-width: 760px) 90vw, (max-width: 1240px) 40vw, 480px"
            preload
          />
        </div>
      </section>

      <section className="home-library" aria-labelledby="home-resources">
        <div className="section-heading" data-reveal="">
          <h2 id="home-resources">{ta.resources}</h2>
        </div>
        <TopicGrid />
      </section>

      <Link className="home-guide panel" href="/guide" data-reveal="">
        <span className="step-icon"><HandHeart size={21} aria-hidden="true" /></span>
        <span>{ta.familyGuide}</span>
        <ArrowUpRight size={17} aria-hidden="true" />
      </Link>
    </PageContainer>
  );
}
