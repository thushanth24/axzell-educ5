import {
  ArrowDown,
  ArrowUpRight,
  BookOpen,
  CircleCheck,
  Gift,
  Languages,
  ListChecks,
  Play,
  Smartphone,
  Sparkles,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { PageContainer } from "@/components/layout/page-container";
import { GradeCard } from "@/components/ui/grade-card";
import { TeacherIntroduction } from "@/components/ui/teacher-introduction";
import { GRADE_OPTIONS } from "@/constants/grades";
import { ta } from "@/constants/tamil";
import { TopicGrid } from "@/features/resources/topic-grid";
import { PracticeSteps } from "./practice-steps";

const benefitIcons = [Gift, CircleCheck, BookOpen, Play, Smartphone];

export function HomeScreen() {
  return (
    <div className="home-page">
      <div className="home-masthead">
        <section className="shell hero" aria-labelledby="hero-title">
          <div className="hero-copy" data-enter="">
            <p className="hero-label">{ta.heroLabel}</p>
            <h1 id="hero-title">
              <span>{ta.heroHeadline}</span>
              <span>{ta.heroHeadlineAccent}</span>
            </h1>
            <p className="hero-description">{ta.heroIntro}</p>
            <div className="hero-actions">
              <a className="button primary hero-action" href="#grades">
                {ta.today}
                <ArrowDown size={17} aria-hidden="true" />
              </a>
              <Link className="button secondary hero-about" href="/resources">
                {ta.resources}
                <ArrowUpRight size={17} aria-hidden="true" />
              </Link>
            </div>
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
            <div className="hero-float-badge hero-float-badge-top" aria-hidden="true">
              <span className="hero-float-icon">
                <ListChecks size={16} />
              </span>
              <span>{ta.twenty}</span>
            </div>
            <div className="hero-float-badge hero-float-badge-bottom hero-float-badge-alt" aria-hidden="true">
              <span className="hero-float-icon">
                <Sparkles size={16} />
              </span>
              <span>{ta.free} · {ta.tamilMedium}</span>
            </div>
          </div>
        </section>
        <PageContainer>
          <ul className="learning-facts" data-reveal="feature">
            <li>
              <span>
                <Languages size={19} aria-hidden="true" />
              </span>
              {ta.tamilMedium}
            </li>
            <li>
              <span>
                <ListChecks size={19} aria-hidden="true" />
              </span>
              {ta.dailyTwenty}
            </li>
            <li>
              <span>
                <CircleCheck size={19} aria-hidden="true" />
              </span>
              {ta.free}
            </li>
          </ul>
        </PageContainer>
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
              src="/images/axzell-study-materials.webp"
              alt={ta.studyMaterials}
              width={560}
              height={410}
              sizes="(max-width: 760px) 92vw, 38vw"
              unoptimized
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
