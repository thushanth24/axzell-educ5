import { LifeBuoy, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { PageContainer } from "@/components/layout/page-container";
import { PortalHero } from "@/components/layout/portal-hero";
import { academy } from "@/constants/academy";
import { ta } from "@/constants/tamil";
import { privacySections, readSupportEmail, supportSections } from "../../../../shared/app-information";

export function AppInformationPage({ privacy = false }: { privacy?: boolean }) {
  const sections = privacy ? privacySections : supportSections;
  const email = readSupportEmail(process.env.ACADEMY_SUPPORT_EMAIL);

  return (
    <>
      <PortalHero
        title={privacy ? ta.privacy : ta.support}
        intro={academy.name}
        icon={privacy ? ShieldCheck : LifeBuoy}
      />
      <PageContainer className="portal-content">
        <div className="app-information">
          {sections.map(({ title, body }) => (
            <section key={title} lang="ta">
              <h2>{title}</h2>
              <p>{body}</p>
            </section>
          ))}
          <section>
            <h2 lang="en">{ta.contact}</h2>
            <p><a href={`mailto:${email}`}>{email}</a></p>
          </section>
          <Link href="/delete-account" lang="en">{ta.deleteAccount}</Link>
          <Link href={privacy ? "/support" : "/privacy"} lang="en">{privacy ? ta.support : ta.privacy}</Link>
        </div>
      </PageContainer>
    </>
  );
}
