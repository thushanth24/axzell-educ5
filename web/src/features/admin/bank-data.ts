import "server-only";

import { notFound } from "next/navigation";
import { adminRead, pageSize, readGrade, readPage, uuid } from "./data";
import { bankSorts, difficulties, questionSources, questionStatuses, usageFilters, type BankDetail, type Taxonomy } from "./bank-model";
import { picked, type Filters } from "./ui";

function allowed(value: string, choices: Record<string, string>) {
  return Object.hasOwn(choices, value) ? value : "";
}

export function bankSearch(params: Filters) {
  const grade = readGrade(picked(params.grade));
  const page = Math.min(readPage(params.page), 40_001);
  const category = picked(params.category);
  const topic = picked(params.topic);
  const filters = {
    grade: grade?.toString() ?? "",
    q: [...picked(params.q).trim()].slice(0, 160).join(""),
    category: uuid.test(category) ? category : "",
    topic: uuid.test(topic) ? topic : "",
    difficulty: allowed(picked(params.difficulty), difficulties),
    status: allowed(picked(params.status), questionStatuses),
    source: allowed(picked(params.source), questionSources),
    usage: allowed(picked(params.usage), usageFilters),
    sort: allowed(picked(params.sort), bankSorts) || "newest",
  };

  return {
    page, filters,
    args: {
      p_grade: grade, p_search: filters.q || null, p_category: filters.category || null,
      p_topic: filters.topic || null, p_difficulty: filters.difficulty || null,
      p_status: filters.status || null, p_source: filters.source || null,
      p_usage: filters.usage || null, p_sort: filters.sort, p_offset: (page - 1) * pageSize,
    },
  };
}

export function bankTaxonomy() {
  return adminRead<Taxonomy>("admin_bank_taxonomy");
}

export async function bankDetail(id: string, page = 1) {
  if (!uuid.test(id)) notFound();
  const question = await adminRead<BankDetail | null>("admin_bank_question", {
    p_id: id, p_offset: (Math.min(page, 40_001) - 1) * pageSize,
  });
  if (!question) notFound();
  return question;
}
