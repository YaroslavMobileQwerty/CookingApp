import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { storage } from '~/shared/services/storage';
import { persistOptions } from '~/shared/store/persist';

interface CounterState {
  count: number;
  increment: () => void;
}

const createCounterStore = (migrate = jest.fn((persisted: unknown) => persisted as CounterState)) =>
  create<CounterState>()(
    persist(
      set => ({ count: 0, increment: () => set(state => ({ count: state.count + 1 })) }),
      persistOptions<CounterState, { count: number }>({
        name: 'counter',
        version: 2,
        migrate,
        partialize: state => ({ count: state.count }),
      }),
    ),
  );

describe('persistOptions', () => {
  beforeEach(() => {
    storage.remove('store.counter');
  });

  it('keeps the state in MMKV under the store name, with its version', () => {
    const useCounter = createCounterStore();
    useCounter.getState().increment();

    expect(JSON.parse(storage.getString('store.counter') ?? '{}')).toEqual({
      state: { count: 1 },
      version: 2,
    });
  });

  it('migrates state written by an older version', async () => {
    storage.set('store.counter', JSON.stringify({ state: { total: 5 }, version: 1 }));
    const migrate = jest.fn((persisted: unknown) => ({
      count: (persisted as { total: number }).total,
    }));

    const useCounter = createCounterStore(migrate as never);
    await useCounter.persist.rehydrate();

    expect(migrate).toHaveBeenCalledWith({ total: 5 }, 1);
    expect(useCounter.getState().count).toBe(5);
  });
});
