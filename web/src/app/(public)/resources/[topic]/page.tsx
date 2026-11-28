import { ArrowLeft, BookOpenText, Lightbulb } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageContainer } from "@/components/layout/page-container";
import { PortalHero } from "@/components/layout/portal-hero";
import { gradePath } from "@/constants/grades";
import { ta } from "@/constants/tamil";
import { findTopic, topics } from "@/features/resources/content";
import { ResourceCheck } from "@/features/resources/resource-check";

type TopicPageProps = { params: Promise<{ topic: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return topics.map(({ id }) => ({ topic: id }));
}

export async function generateMetadata({ params }: TopicPageProps): Promise<Metadata> {
  const topic = findTopic((await params).topic);
  return topic ? { title: topic.title, description: topic.description } : {};
}

export default async function ResourceTopic({ params }: TopicPageProps) {
  const topic = findTopic((await params).topic);
  if (!topic) notFound();

  return (
    <>
      <PortalHero
        title={topic.title}
        intro={topic.description}
        backgroundImage="/images/hero-resources.jpg"
        tone={topic.id}
      >
        <Link className="portal-back" href="/resources">
          <ArrowLeft size={15} aria-hidden="true" />
          {ta.allResources}
        </Link>
      </PortalHero>
      <PageContainer className="portal-content lesson-layout">
        <nav className="lesson-nav panel" aria-label={ta.pickGrade} data-enter="">
          <p>{ta.pickGrade}</p>
          {topic.lessons.map(({ grade }) => (
            <a key={grade} href={`#grade-${grade}`}>
              <span>{ta.grade(grade)}</span>
            </a>
          ))}
        </nav>
        <div className="lesson-stack">
          {topic.lessons.map((lesson) => (
            <section key={lesson.grade} id={`grade-${lesson.grade}`} className="lesson-section panel" data-reveal="">
              <div className="lesson-intro">
                <p className="lesson-grade">{ta.grade(lesson.grade)}</p>
                <h2>{lesson.title}</h2>
                <p>{lesson.method}</p>
              </div>
              <div className="lesson-example">
                <h3>
                  <Lightbulb size={18} aria-hidden="true" />
                  {ta.example}
                </h3>
                <p>{lesson.example}</p>
              </div>
              <h3 className="lesson-try-heading">
                <BookOpenText size={18} aria-hidden="true" />
                {ta.tryLesson}
              </h3>
              {lesson.exercises.map((exercise) => (
                <ResourceCheck key={exercise.question} exercise={exercise} />
              ))}
              <Link className="text-link" href={gradePath(lesson.grade)}>
                {ta.grade(lesson.grade)} · {ta.today}
              </Link>
            </section>
          ))}
          <Link className="button secondary" href="/resources" data-reveal="">
            <ArrowLeft size={16} aria-hidden="true" />
            {ta.allResources}
          </Link>
        </div>
      </PageContainer>
    </>
  );
}
