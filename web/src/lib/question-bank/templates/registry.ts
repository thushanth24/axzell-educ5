import type { TemplateSpec } from "./engine";
import { arithmeticTemplates } from "./arithmetic-templates";
import { measurementTemplates } from "./measurement-templates";
import { reasoningTemplates } from "./reasoning-templates";

export const TEMPLATE_REGISTRY: readonly TemplateSpec[] = [
  ...arithmeticTemplates,
  ...measurementTemplates,
  ...reasoningTemplates,
];

const TEMPLATE_BY_ID = new Map<string, TemplateSpec>(
  TEMPLATE_REGISTRY.map((template) => [template.id, template]),
);

export function getTemplateById(templateId: string): TemplateSpec | undefined {
  return TEMPLATE_BY_ID.get(templateId);
}

export function getTemplateInventorySummary() {
  const byCategory: Record<string, number> = {};
  const byGrade: Record<4 | 5, number> = { 4: 0, 5: 0 };
  const byDifficulty: Record<string, number> = { easy: 0, medium: 0, hard: 0 };

  for (const t of TEMPLATE_REGISTRY) {
    byCategory[t.categorySlug] = (byCategory[t.categorySlug] ?? 0) + 1;
    for (const g of t.grades) byGrade[g]++;
    for (const d of t.difficulties) byDifficulty[d]++;
  }

  return {
    totalTemplates: TEMPLATE_REGISTRY.length,
    byCategory,
    byGrade,
    byDifficulty,
  };
}
