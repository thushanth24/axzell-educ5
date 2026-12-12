import { ArrowRight, BookOpenCheck, CircleCheck, Smartphone } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { PageContainer } from "@/components/layout/page-container";
import { GRADE_OPTIONS, gradePath } from "@/constants/grades";

const steps = [
  { icon: Smartphone, title: "Sign in by phone", detail: "Use a parent or guardian’s mobile number to get a code by SMS." },
  { icon: BookOpenCheck, title: "Take today’s quiz", detail: "Choose your grade and answer the questions in Tamil." },
  { icon: CircleCheck, title: "Review your answers", detail: "See your score and read the explanations after you submit." },
];

export default function Home() {
  return (
    <>
      <section className="landing-hero" aria-labelledby="landing-title">
        <PageContainer className="landing-hero-inner">
          <div className="landing-hero-copy" data-enter="">
            <p className="landing-intro-label">Grade 4 &amp; Grade 5</p>
            <h1 id="landing-title">Daily scholarship<br />practice <em>in Tamil.</em></h1>
            <p>One 20-question quiz per grade, every day. Choose your grade to get started.</p>

            <div className="landing-grade-links" role="group" aria-label="Choose your grade">
              {GRADE_OPTIONS.map(grade => (
                <Link key={grade} href={gradePath(grade)} className={`landing-grade-link landing-grade-${grade}`}>
                  <span><strong>Grade {grade}</strong><small>Open daily quiz</small></span>
                  <ArrowRight size={20} aria-hidden="true" />
                </Link>
              ))}
            </div>
            <a className="landing-text-link" href="#how-it-works">New to Axzell? See how it works</a>
          </div>

          <div className="landing-photo landing-photo-students" data-enter="photo">
            <Image
              src="/images/axzell-study-room.webp"
              alt="Two students practising together in a school library"
              fill
              sizes="(max-width: 760px) 90vw, (max-width: 1000px) 26vw, 250px"
              preload
            />
          </div>
          <div className="landing-photo landing-photo-books" data-enter="photo">
            <Image src="/images/hero-practice.jpg" alt="An open workbook and pencils on a desk" fill sizes="240px" />
            <div className="landing-notebook" aria-hidden="true">
              <span className="landing-notebook-rule" />
              <span className="landing-notebook-rule" />
              <span className="landing-notebook-rule" />
              <span className="landing-notebook-check" />
            </div>
          </div>
        </PageContainer>
      </section>

      <PageContainer className="landing-page">
        <section className="landing-how" id="how-it-works" aria-labelledby="landing-how-title">
          <h2 id="landing-how-title" data-reveal="">How it works</h2>
          <ol className="landing-steps" data-reveal-items="">
            {steps.map(({ icon: Icon, title, detail }) => (
              <li key={title}>
                <span className="landing-step-icon" data-pop-icon=""><Icon size={23} aria-hidden="true" /></span>
                <h3>{title}</h3>
                <p>{detail}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="landing-family" aria-labelledby="landing-family-title">
          <div>
            <h2 id="landing-family-title">For parents and guardians</h2>
            <p>Learn how Axzell supports daily practice, or find the WhatsApp group for your child’s grade.</p>
          </div>
          <Link href="/about#whatsapp-groups-title" className="button secondary">
            Find your WhatsApp group <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </section>
      </PageContainer>
    </>
  );
}
