import { bankTaxonomy } from "@/features/admin/bank-data";
import { bankPath } from "@/features/admin/bank-model";
import { BankQuestionEditor } from "@/features/admin/bank-question";
import { Header } from "@/features/admin/ui";

export default async function NewBankQuestionPage() {
  const taxonomy = await bankTaxonomy();
  return (
    <>
      <Header title="New question" back={{ href: bankPath, label: "Question Bank" }} />
      <section className="admin-panel">
        <BankQuestionEditor taxonomy={taxonomy} />
      </section>
    </>
  );
}
