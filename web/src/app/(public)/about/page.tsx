import { ArrowRight, Mail } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ContactForm } from "@/components/about/contact-form";
import { PageContainer } from "@/components/layout/page-container";
import { WhatsAppGroups } from "@/components/ui/whatsapp-groups";
import { readSupportEmail } from "../../../../../shared/app-information";

export const metadata: Metadata = {
  title: "About Axzell Education",
  description: "Tamil-medium scholarship exam preparation for Grade 4 and Grade 5 students in Sri Lanka.",
};

export default function AboutPage() {
  const supportEmail = readSupportEmail(process.env.ACADEMY_SUPPORT_EMAIL);

  return (
    <PageContainer className="about-story">
      <section className="about-hero" aria-labelledby="about-title">
        <div className="about-intro">
          <p className="about-brand">Axzell Education</p>
          <h1 id="about-title">Tamil-medium scholarship preparation</h1>
          <p>Axzell Education helps Grade 4 and Grade 5 students in Sri Lanka prepare for the scholarship exam through daily practice and clear explanations in Tamil.</p>
          <div className="about-actions">
            <Link className="button primary" href="/dashboard">
              Start practising <ArrowRight size={18} aria-hidden />
            </Link>
            <a className="about-text-link" href="#programme">View the programme</a>
          </div>
        </div>
        <div className="about-photo">
          <Image
            src="/images/hero-practice.jpg"
            alt="Books and an open notebook on a study desk"
            fill
            sizes="(max-width: 760px) 92vw, (max-width: 1350px) 46vw, 600px"
            preload
          />
        </div>
      </section>

      <section className="about-programme" id="programme" aria-labelledby="about-programme-title">
        <div className="about-programme-intro">
          <h2 id="about-programme-title">The scholarship programme</h2>
          <p>Our aim is to make scholarship preparation accessible to Tamil-medium families. Students can practise independently and revisit explanations at their own pace.</p>
        </div>
        <dl className="about-programme-details">
          <div>
            <dt>Practice for your grade</dt>
            <dd>Grade 4 and Grade 5 students each have a daily quiz with 20 questions in Tamil.</dd>
          </div>
          <div>
            <dt>Review your answers</dt>
            <dd>After each quiz, check your results and read explanations to understand each answer.</dd>
          </div>
          <div>
            <dt>Keep track of your progress</dt>
            <dd>Return to your results on the same browser to see how you performed in earlier quizzes.</dd>
          </div>
        </dl>
      </section>

      <WhatsAppGroups viaLogin title="WhatsApp groups for families" />

      <section className="about-contact" id="contact" aria-labelledby="about-contact-title">
        <div>
          <h2 id="about-contact-title">Contact us</h2>
          <p>Get help with signing in, your student account, or the scholarship programme.</p>
          <div className="about-contact-links">
            <a className="about-contact-email" href={`mailto:${supportEmail}`}>
              <Mail size={19} aria-hidden />
              {supportEmail}
            </a>
            <Link className="about-text-link" href="/support">Visit the support page</Link>
          </div>
        </div>
        <ContactForm email={supportEmail} />
        <div className="about-contact-samples">
          <h3>Sample office details</h3>
          <dl>
            <div><dt>Phone</dt><dd>+94 7X XXX XXXX</dd></div>
            <div><dt>Location</dt><dd>Colombo, Sri Lanka</dd></div>
            <div><dt>Office hours</dt><dd>Monday–Friday, 9 am–5 pm (Sri Lanka time)</dd></div>
          </dl>
        </div>
      </section>
    </PageContainer>
  );
}
