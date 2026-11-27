import Link from "next/link";
import { PageContainer } from "@/components/layout/page-container";
import { EmptyState } from "@/components/ui/states";
import { ta } from "@/constants/tamil";

export default function NotFound() {
  return <PageContainer className="subpage narrow"><EmptyState message={ta.notFound}>
    <Link href="/" className="button primary">{ta.backHome}</Link>
  </EmptyState></PageContainer>;
}
