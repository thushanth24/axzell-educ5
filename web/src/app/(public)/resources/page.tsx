import type { Metadata } from "next";
import { PageContainer } from "@/components/layout/page-container";
import { PortalHero } from "@/components/layout/portal-hero";
import { ta } from "@/constants/tamil";
import { TopicGrid } from "@/features/resources/topic-grid";

export const metadata: Metadata = { title: ta.resources, description: ta.resourceIntro };

export default function ResourceLibrary() {
  return <>
    <PortalHero title={ta.resources} intro={ta.resourceIntro} backgroundImage="/images/hero-resources.jpg" />
    <PageContainer className="portal-content">
      <TopicGrid />
    </PageContainer>
  </>;
}
