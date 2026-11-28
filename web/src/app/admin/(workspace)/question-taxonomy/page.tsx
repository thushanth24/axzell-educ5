import Link from "next/link";
import { saveBankTaxonomy } from "@/features/admin/bank-actions";
import { bankTaxonomy } from "@/features/admin/bank-data";
import { taxonomyPath, topicLabel, type TaxonomyEntry, type Topic } from "@/features/admin/bank-model";
import { ActionForm } from "@/features/admin/form";
import { Badge, Header, picked, queryLink, type Filters } from "@/features/admin/ui";

function TaxonomyFields({ kind, entry }: { kind: "category" | "topic"; entry?: TaxonomyEntry }) {
  return <>
    <input type="hidden" name="kind" value={kind} />
    {entry ? <>
      <input type="hidden" name="id" value={entry.id} />
      <input type="hidden" name="expected" value={entry.updated_at} />
      <p className="admin-muted">Slug <code>{entry.slug}</code></p>
    </> : <label>Slug
      <input name="slug" required maxLength={64} pattern="[a-z0-9]+(?:\x2d[a-z0-9]+)*" />
      <small>Use lowercase English letters, numbers and hyphens.</small>
    </label>}
    <label>Tamil display name<input name="name" lang="ta-LK" required maxLength={120} defaultValue={entry?.name_ta} /></label>
    <label className="admin-check"><input name="active" type="checkbox" defaultChecked={entry?.active ?? true} />Active</label>
  </>;
}

function TopicFields({ category, parents, topic }: {
  category: TaxonomyEntry; parents: Topic[]; topic?: Topic;
}) {
  return <>
    <input type="hidden" name="category" value={category.id} />
    <TaxonomyFields kind="topic" entry={topic} />
    {!topic && <label>Parent topic
      <select name="parent" defaultValue="">
        <option value="">None · create a top-level topic</option>
        {parents.map((parent) => <option key={parent.id} value={parent.id} lang="ta-LK">{parent.name_ta}</option>)}
      </select>
    </label>}
    <fieldset className="admin-bank-grades">
      <legend>Grade availability</legend>
      {([4, 5] as const).map((grade) => (
        <label key={grade} className="admin-check">
          <input type="checkbox" name={`grade-${grade}`} defaultChecked={topic?.grades.includes(grade) ?? true} />Grade {grade}
        </label>
      ))}
    </fieldset>
  </>;
}

export default async function QuestionTaxonomyPage({ searchParams }: { searchParams: Promise<Filters> }) {
  const [taxonomy, filters] = await Promise.all([bankTaxonomy(), searchParams]);
  const category = taxonomy.categories.find(({ id }) => id === picked(filters.category)) ?? taxonomy.categories[0];
  const topics = taxonomy.topics.filter(({ category_id }) => category_id === category?.id);
  const parents = topics.filter(({ parent_id }) => parent_id === null);
  const visibleTopics = parents.flatMap((parent) => [parent, ...topics.filter(({ parent_id }) => parent_id === parent.id)]);

  return (
    <>
      <Header title="Categories and Topics" description="Manage Tamil classifications and choose which grades can use each topic." />
      {filters.saved === "1" && <p className="admin-notice success" role="status">Taxonomy saved.</p>}
      <div className="admin-two-columns">
        <section className="admin-panel">
          <h2>Categories</h2>
          <nav aria-label="Question categories" className="admin-taxonomy-nav">
            {taxonomy.categories.map((item) => (
              <Link key={item.id} aria-current={category?.id === item.id ? "page" : undefined}
                href={queryLink(taxonomyPath, { category: item.id })}>
                <span lang="ta-LK">{item.name_ta}</span>
                <Badge tone={item.active ? "green" : "muted"}>{item.active ? "Active" : "Inactive"}</Badge>
              </Link>
            ))}
          </nav>
          <details className="admin-bank-details" key={taxonomy.categories.length}>
            <summary>New category</summary>
            <div className="admin-bank-fields">
              <ActionForm action={saveBankTaxonomy}>
                <TaxonomyFields kind="category" />
                <button className="admin-button" type="submit">Add category</button>
              </ActionForm>
            </div>
          </details>
        </section>
        {category && <section className="admin-panel">
          <h2><span lang="ta-LK">{category.name_ta}</span></h2>
          <details className="admin-bank-details" key={`${category.id}-${category.updated_at}`}>
            <summary>Edit category</summary>
            <div className="admin-bank-fields">
              <ActionForm action={saveBankTaxonomy}>
                <TaxonomyFields kind="category" entry={category} />
                <button className="admin-button" type="submit">Save category</button>
              </ActionForm>
            </div>
          </details>
          <h2 className="admin-taxonomy-heading">Topics and subtopics</h2>
          {!category.active && <p className="admin-notice">Activate this category to make its topics available for new questions.</p>}
          {visibleTopics.map((topic) => (
            <details className="admin-bank-details" key={`${topic.id}-${topic.updated_at}`}>
              <summary>
                <span lang="ta-LK">{topicLabel(topic, topics)}</span>{" "}
                <Badge tone={topic.active ? "green" : "muted"}>{topic.active ? "Active" : "Inactive"}</Badge>
              </summary>
              <div className="admin-bank-fields">
                <ActionForm action={saveBankTaxonomy}>
                  <TopicFields category={category} parents={parents} topic={topic} />
                  <button className="admin-button" type="submit">Save topic</button>
                </ActionForm>
              </div>
            </details>
          ))}
          {visibleTopics.length === 0 && <p className="admin-muted">No topics in this category yet.</p>}
          <details className="admin-bank-details" key={`${category.id}-${topics.length}`}>
            <summary>New topic or subtopic</summary>
            <div className="admin-bank-fields">
              <ActionForm action={saveBankTaxonomy}>
                <TopicFields category={category} parents={parents} />
                <button className="admin-button" type="submit">Add topic</button>
              </ActionForm>
            </div>
          </details>
        </section>}
      </div>
    </>
  );
}
