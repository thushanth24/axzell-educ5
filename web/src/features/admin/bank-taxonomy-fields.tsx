"use client";

import { useState } from "react";
import { isTopicAvailable, topicLabel, type BankQuestion, type Taxonomy } from "./bank-model";

export function QuestionClassification({ taxonomy, question }: { taxonomy: Taxonomy; question?: BankQuestion }) {
  const [grade, setGrade] = useState(question?.grade ?? 4);
  const categories = taxonomy.categories.filter((category) => category.active);
  const initialCategory = categories.some(({ id }) => id === question?.category_id) ? question?.category_id ?? "" : "";
  const [category, setCategory] = useState(initialCategory);
  const available = taxonomy.topics.filter((topic) => topic.category_id === category && isTopicAvailable(topic, taxonomy.topics, grade));
  const [topic, setTopic] = useState(question?.topic_id ?? "");

  return (
    <div className="admin-question-options">
      <label>Grade
        {question ? <>
          <span>Grade {question.grade}</span><input type="hidden" name="grade" value={question.grade} />
        </> : <select name="grade" value={grade} onChange={(event) => {
          setGrade(event.target.value === "5" ? 5 : 4);
          setTopic("");
        }}>
          <option value={4}>Grade 4</option><option value={5}>Grade 5</option>
        </select>}
      </label>
      <label>Category
        <select name="category" required value={category} onChange={(event) => {
          setCategory(event.target.value);
          setTopic("");
        }}>
          <option value="">Choose a category</option>
          {categories.map((item) => <option lang="ta-LK" value={item.id} key={item.id}>{item.name_ta}</option>)}
        </select>
      </label>
      <label>Topic or subtopic
        <select name="topic" required value={available.some(({ id }) => id === topic) ? topic : ""} onChange={(event) => setTopic(event.target.value)}>
          <option value="">Choose a topic or subtopic</option>
          {available.map((item) => <option lang="ta-LK" value={item.id} key={item.id}>{topicLabel(item, taxonomy.topics)}</option>)}
        </select>
        {category && available.length === 0 && <small>No active topics are available for this grade.</small>}
      </label>
    </div>
  );
}

export function BankTaxonomyFilters({ taxonomy, category, topic }: { taxonomy: Taxonomy; category: string; topic: string }) {
  const [categoryId, setCategoryId] = useState(category);
  const [topicId, setTopicId] = useState(topic);
  return (
    <>
      <label>Category
        <select name="category" value={categoryId} onChange={(event) => {
          setCategoryId(event.target.value);
          setTopicId("");
        }}>
          <option value="">All categories</option>
          {taxonomy.categories.map((item) => <option lang="ta-LK" value={item.id} key={item.id}>{item.name_ta}</option>)}
        </select>
      </label>
      <label>Topic or subtopic
        <select name="topic" value={topicId} onChange={(event) => setTopicId(event.target.value)}>
          <option value="">All topics</option>
          {taxonomy.categories.filter((item) => !categoryId || item.id === categoryId).map((item) => (
            <optgroup label={item.name_ta} lang="ta-LK" key={item.id}>
              {taxonomy.topics.filter((entry) => entry.category_id === item.id).map((entry) => (
                <option value={entry.id} key={entry.id}>{topicLabel(entry, taxonomy.topics)}</option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>
    </>
  );
}
