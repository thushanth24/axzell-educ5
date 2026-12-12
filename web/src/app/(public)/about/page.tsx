import { ArrowRight, BookOpen, CircleCheck, Flag, Layers, MessageCircle, Pencil } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PageContainer } from "@/components/layout/page-container";
import { WhatsAppGroups } from "@/components/ui/whatsapp-groups";

export const metadata: Metadata = {
  title: "About",
  description: "Learn about Axzell Education and daily Tamil-medium scholarship practice for Grades 4 and 5.",
};

export default function AboutPage() {
  return (
    <PageContainer className="about-story">
      <section className="about-story-hero about-story-split" aria-labelledby="about-title">
        <div>
          <p className="about-story-label">About us</p>
          <h1 id="about-title">Learning today.<br /><em>Leading tomorrow.</em></h1>
          <p>Axzell helps Sri Lankan students prepare for the scholarship exam. We make daily practice in Tamil easy to access and simple to follow.</p>
          <a className="button primary" href="#programme">
            Explore learning <ArrowRight size={18} aria-hidden="true" />
          </a>
        </div>
        <div className="about-story-image about-story-hero-image">
          <Image
            src="/images/axzell-study-room.webp"
            alt="Two students practising together in a school library"
            fill
            sizes="(max-width: 760px) 92vw, (max-width: 1350px) 50vw, 680px"
            preload
          />
        </div>
      </section>

      <section className="about-story-identity about-story-split" aria-labelledby="about-identity-title">
        <div className="about-story-illustration">
          <Image src="/images/study-together.webp" alt="Illustration of two children writing in a workbook" width={1000} height={667} sizes="(max-width: 760px) 92vw, 42vw" />
        </div>
        <div>
          <Image className="about-story-logo" src="/images/axzell-logo.webp" alt="Axzell Education" width={96} height={133} unoptimized />
          <p className="about-story-label">Who we are</p>
          <h2 id="about-identity-title">Helping every child learn with confidence.</h2>
          <p>We build online learning tools for Sri Lankan families. Students can practise in Tamil, see their results, and learn from each answer.</p>
          <ul className="about-story-values">
            <li><CircleCheck size={21} aria-hidden="true" /> Easy access to learning</li>
            <li><CircleCheck size={21} aria-hidden="true" /> Practice at your own pace</li>
            <li><CircleCheck size={21} aria-hidden="true" /> Clear explanations in Tamil</li>
          </ul>
        </div>
      </section>

      <section className="about-story-purpose" aria-label="Our mission and vision">
        <article className="about-story-mission">
          <BookOpen size={36} strokeWidth={1.45} aria-hidden="true" />
          <h2>Our mission</h2>
          <p>Make Tamil-medium learning accessible to every child.</p>
        </article>
        <article className="about-story-vision">
          <Flag size={36} strokeWidth={1.45} aria-hidden="true" />
          <h2>Our vision</h2>
          <p>A future where every Sri Lankan child can learn with confidence and reach their potential.</p>
        </article>
      </section>

      <section className="about-story-programme about-story-split" id="programme" aria-labelledby="about-programme-title">
        <div>
          <p className="about-story-label">Current programme</p>
          <h2 id="about-programme-title">Grade 4 &amp; 5 scholarship preparation</h2>
          <p>Answer 20 questions in your grade’s daily quiz, then review the answers and explanations at your own pace.</p>
          <ul className="about-story-features" aria-label="Programme features">
            <li><Pencil size={17} aria-hidden="true" /> Daily quizzes</li>
            <li><Layers size={17} aria-hidden="true" /> Tamil medium</li>
            <li><MessageCircle size={17} aria-hidden="true" /> Answer explanations</li>
          </ul>
          <Link className="about-story-programme-link" href="/dashboard">
            Explore the programme <ArrowRight size={19} aria-hidden="true" />
          </Link>
        </div>
        <div className="about-story-image about-story-programme-image">
          <Image
            src="/images/hero-practice.jpg"
            alt="An open notebook, pencils, and books ready for practice"
            fill
            sizes="(max-width: 760px) 92vw, (max-width: 1350px) 46vw, 620px"
          />
        </div>
      </section>

      <WhatsAppGroups viaLogin />
    </PageContainer>
  );
}
