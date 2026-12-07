import { DEPARTMENTS, type DepartmentId } from './departments';
import type { ShoppingItem } from './types';

// G1 sections: by department (default) or by recipe («⋯» → «За відділами / За рецептами»).
// Bought rows leave their section for «Куплено» at the bottom.

export type ShoppingSort = 'department' | 'recipe';

export type SectionKey =
  | { kind: 'department'; id: DepartmentId }
  | { kind: 'recipe'; id: string; title: string }
  | { kind: 'manual' };

export interface ShoppingSection {
  // Stable id for collapsing and analytics: the department, the recipe id, or `manual`.
  id: string;
  key: SectionKey;
  items: ShoppingItem[];
}

const byAdded = (a: ShoppingItem, b: ShoppingItem) =>
  a.addedAt - b.addedAt || a.id.localeCompare(b.id);

const byDepartment = (items: ShoppingItem[]): ShoppingSection[] =>
  DEPARTMENTS.map(id => ({
    id,
    key: { kind: 'department' as const, id },
    items: items.filter(item => item.department === id).sort(byAdded),
  })).filter(section => section.items.length > 0);

// A row from several recipes shows in each of them; a row typed by hand goes under `manual`.
const byRecipe = (items: ShoppingItem[]): ShoppingSection[] => {
  const sections = new Map<string, ShoppingSection>();
  const manual: ShoppingItem[] = [];
  for (const item of [...items].sort(byAdded)) {
    if (item.sources.length === 0) {
      manual.push(item);
      continue;
    }
    for (const source of item.sources) {
      const section = sections.get(source.recipeId) ?? {
        id: source.recipeId,
        key: { kind: 'recipe' as const, id: source.recipeId, title: source.title },
        items: [],
      };
      if (!section.items.includes(item)) section.items.push(item);
      sections.set(source.recipeId, section);
    }
  }
  return [
    ...sections.values(),
    ...(manual.length > 0
      ? [{ id: 'manual', key: { kind: 'manual' as const }, items: manual }]
      : []),
  ];
};

export const groupItems = (
  items: ShoppingItem[],
  sort: ShoppingSort,
): { sections: ShoppingSection[]; bought: ShoppingItem[] } => {
  const open = items.filter(item => !item.checked);
  return {
    sections: sort === 'department' ? byDepartment(open) : byRecipe(open),
    bought: items.filter(item => item.checked).sort(byAdded),
  };
};
