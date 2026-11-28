"use client";

import { PageContainer } from "@/components/layout/page-container";
import { ErrorState } from "@/components/ui/states";

export default function Error({ reset }: { reset: () => void }) {
  return <PageContainer className="subpage narrow"><ErrorState retry={reset} /></PageContainer>;
}
