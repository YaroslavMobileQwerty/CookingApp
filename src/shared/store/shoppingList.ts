import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { DepartmentId } from '~/domain/shopping/departments';
import type { ShoppingSort } from '~/domain/shopping/group';
import type { ShoppingItem } from '~/domain/shopping/types';

import { persistOptions } from './persist';

// G1–G3: the shopping list on the device. It works fully offline; every change also goes to the
// sync queue (`services/shopping`). Merging and grouping live in `domain/shopping`.

interface PersistedShopping {
  items: Record<string, ShoppingItem>;
  // G3 «Відділ»: the choice is remembered for the product (`itemKey`).
  departmentByKey: Record<string, DepartmentId>;
  sort: ShoppingSort;
  collapsed: string[];
}

interface ShoppingListState extends PersistedShopping {
  // G2 «Додати N позицій»: the rows G1 lights up for 2 s. Not kept between launches.
  highlighted: string[];
  setHighlighted: (ids: string[]) => void;
  // Writes these rows as they are (new or changed).
  put: (items: ShoppingItem[]) => void;
  remove: (ids: string[]) => void;
  rememberDepartment: (key: string, department: DepartmentId) => void;
  setSort: (sort: ShoppingSort) => void;
  setCollapsed: (sectionId: string, collapsed: boolean) => void;
}

const VERSION = 1;

const EMPTY: PersistedShopping = {
  items: {},
  departmentByKey: {},
  sort: 'department',
  collapsed: [],
};

const migrate = (persisted: unknown, fromVersion: number): PersistedShopping =>
  fromVersion === VERSION && persisted && typeof persisted === 'object' && 'items' in persisted
    ? { ...EMPTY, ...(persisted as PersistedShopping) }
    : EMPTY;

export const useShoppingListStore = create<ShoppingListState>()(
  persist(
    set => ({
      ...EMPTY,
      highlighted: [],
      setHighlighted: ids => set({ highlighted: ids }),
      put: items =>
        set(state => ({
          items: { ...state.items, ...Object.fromEntries(items.map(item => [item.id, item])) },
        })),
      remove: ids =>
        set(state => ({
          items: Object.fromEntries(
            Object.entries(state.items).filter(([id]) => !ids.includes(id)),
          ),
        })),
      rememberDepartment: (key, department) =>
        set(state => ({ departmentByKey: { ...state.departmentByKey, [key]: department } })),
      setSort: sort => set({ sort }),
      setCollapsed: (sectionId, collapsed) =>
        set(state => ({
          collapsed: collapsed
            ? [...state.collapsed.filter(id => id !== sectionId), sectionId]
            : state.collapsed.filter(id => id !== sectionId),
        })),
    }),
    persistOptions<ShoppingListState, PersistedShopping>({
      name: 'shoppingList',
      version: VERSION,
      migrate,
      partialize: ({ items, departmentByKey, sort, collapsed }) => ({
        items,
        departmentByKey,
        sort,
        collapsed,
      }),
    }),
  ),
);
