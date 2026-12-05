import { LifeBuoy, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { PageContainer } from "@/components/layout/page-container";
import { PortalHero } from "@/components/layout/portal-hero";
import { academy } from "@/constants/academy";
import { privacySections, readSupportEmail, supportSections } from "../../../../shared/app-information";

export function AppInformationPage({ privacy = false }: { privacy?: boolean }) {
  const sections = privacy ? privacySections : supportSections;
  const email = readSupportEmail(process.env.ACADEMY_SUPPORT_EMAIL);

  return (
    <>
      <PortalHero
        title={privacy ? "தனியுரிமைக் கொள்கை" : "செயலி உதவி"}
        intro={academy.name}
        icon={privacy ? ShieldCheck : LifeBuoy}
      />
      <PageContainer className="portal-content">
        <div className="app-information">
          {sections.map(({ title, body }) => (
            <section key={title}>
              <h2>{title}</h2>
              <p>{body}</p>
            </section>
          ))}
          <section>
            <h2>தொடர்புக்கு</h2>
            <p><a href={`mailto:${email}`}>{email}</a></p>
          </section>
          <Link href="/delete-account">கணக்கு நீக்கத்தைக் கோருங்கள்</Link>
          <Link href={privacy ? "/support" : "/privacy"}>{privacy ? "செயலி உதவி" : "தனியுரிமைக் கொள்கை"}</Link>
        </div>
      </PageContainer>
    </>
  );
}
