import { DEPARTMENTS, type DepartmentId } from './departments';
import type { ShoppingItem } from './types';

// G1 «Поділитись»: the list as plain text, only what is not bought yet, grouped by department.
// The words (department names, quantities) come from the screen, which has i18n.

export interface ShareWords {
  department: (id: DepartmentId) => string;
  // «цибуля — 4 шт», with the note if there is one.
  line: (item: ShoppingItem) => string;
}

export const shoppingListText = (items: ShoppingItem[], words: ShareWords): string =>
  DEPARTMENTS.map(id => {
    const lines = items
      .filter(item => !item.checked && item.department === id)
      .sort((a, b) => a.addedAt - b.addedAt)
      .map(item => `• ${words.line(item)}`);
    return lines.length > 0 ? [words.department(id), ...lines].join('\n') : '';
  })
    .filter(Boolean)
    .join('\n\n');
