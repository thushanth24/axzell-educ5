import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CircleCheck,
  Gift,
  Play,
  Smartphone,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { PageContainer } from "@/components/layout/page-container";
import { GradeCard } from "@/components/ui/grade-card";
import { TeacherIntroduction } from "@/components/ui/teacher-introduction";
import { GRADE_OPTIONS, gradePath } from "@/constants/grades";
import { ta } from "@/constants/tamil";
import { TopicGrid } from "@/features/resources/topic-grid";
import { PracticeSteps } from "./practice-steps";

const benefitIcons = [Gift, CircleCheck, BookOpen, Play, Smartphone];

export function HomeScreen() {
  return (
    <div className="home-page">
      <div className="home-masthead">
        <div className="masthead-bg" aria-hidden="true">
          <Image src="/images/hero-practice.jpg" alt="" fill sizes="100vw" priority />
          <span className="masthead-scrim" />
        </div>
        <section className="shell hero" aria-labelledby="hero-title">
          <div className="hero-copy" data-enter="">
            <p className="hero-label">{ta.heroLabel}</p>
            <h1 id="hero-title">
              <span>{ta.heroHeadline}</span>
              <span>{ta.heroHeadlineAccent}</span>
            </h1>
            <p className="hero-description">{ta.heroIntro}</p>
            <div className="hero-grade-actions" aria-label={ta.pickGrade}>
              <Link className="button primary hero-grade-btn" href={gradePath(4)}>
                <span>{ta.grade(4)}</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link className="button primary hero-grade-btn" href={gradePath(5)}>
                <span>{ta.grade(5)}</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link className="button secondary hero-about" href="/resources">
                <span>{ta.resources}</span>
                <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
            </div>
            <p className="hero-offer-line">{ta.offerLine}</p>
          </div>
          <div className="hero-art" data-enter="photo">
            <div className="hero-photo">
              <Image
                src="/images/axzell-study-room.webp"
                alt={ta.studyPhoto}
                fill
                sizes="(max-width: 760px) 100vw, 46vw"
                preload
              />
            </div>
          </div>
        </section>
      </div>

      <PageContainer className="home-content">
        <section className="home-section grade-section" id="grades" aria-labelledby="grades-heading">
          <div className="section-heading section-heading-split" data-reveal="">
            <div>
              <h2 id="grades-heading">{ta.pickGrade}</h2>
              <p>{ta.pathsIntro}</p>
            </div>
            <Link className="button secondary" href="/practice">
              {ta.practiceHub}
              <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </div>
          <div className="grade-grid" data-reveal-items="">
            {GRADE_OPTIONS.map((grade) => (
              <GradeCard grade={grade} key={grade} />
            ))}
          </div>
        </section>
      </PageContainer>

      <div className="home-library">
        <PageContainer>
          <section aria-labelledby="home-resources">
            <div className="section-heading section-heading-split" data-reveal="">
              <div>
                <h2 id="home-resources">{ta.resources}</h2>
                <p>{ta.resourceIntro}</p>
              </div>
              <Link className="button secondary" href="/resources">
                {ta.allResources}
                <ArrowUpRight size={17} aria-hidden="true" />
              </Link>
            </div>
            <TopicGrid />
          </section>
        </PageContainer>
      </div>

      <PageContainer className="home-bottom">
        <section className="family-feature" aria-labelledby="home-family" data-reveal="feature">
          <div>
            <p className="hero-label">{ta.familyGuide}</p>
            <h2 id="home-family">{ta.homeFamilyTitle}</h2>
            <p>{ta.homeFamilyCopy}</p>
            <Link className="button primary" href="/guide">
              {ta.openGuide}
              <ArrowUpRight size={17} aria-hidden="true" />
            </Link>
          </div>
          <div className="family-feature-media">
            <Image
              src="/images/hero-guide.jpg"
              alt={ta.studyMaterials}
              fill
              sizes="(max-width: 760px) 100vw, 45vw"
            />
          </div>
        </section>

        <PracticeSteps />

        <section className="home-section benefits-section" aria-labelledby="benefits-heading">
          <div className="section-heading" data-reveal="">
            <h2 id="benefits-heading">{ta.benefits}</h2>
          </div>
          <ul className="benefit-grid" data-reveal-items="">
            {ta.benefitItems.map((benefit, index) => {
              const Icon = benefitIcons[index];
              return (
                <li key={benefit}>
                  <span className="benefit-icon" aria-hidden="true">
                    <Icon size={20} />
                  </span>
                  <span>{benefit}</span>
                </li>
              );
            })}
          </ul>
        </section>
        <TeacherIntroduction />
      </PageContainer>
    </div>
  );
}
