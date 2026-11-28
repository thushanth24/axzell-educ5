import Link from "next/link";
import { Sparkles } from "lucide-react";
import { generatorPath } from "@/features/admin/bank-model";
import { syncAndListTemplates } from "@/features/admin/generator-actions";
import { TemplatesWorkspace } from "@/features/admin/templates-workspace";
import { Header } from "@/features/admin/ui";
import { getTemplateInventorySummary } from "@/lib/question-bank/templates/registry";

export default async function QuestionTemplatesPage() {
  const { templates } = await syncAndListTemplates();
  const inventory = getTemplateInventorySummary();

  return (
    <>
      <Header
        title="Question Templates"
        description="Manage versioned deterministic Tamil question templates, approvals, safe parameters, and multiseed checks."
        action={
          <Link href={generatorPath} className="admin-button">
            <Sparkles size={17} aria-hidden />Open generator
          </Link>
        }
      />
      <TemplatesWorkspace templates={templates} inventory={inventory} />
    </>
  );
}
