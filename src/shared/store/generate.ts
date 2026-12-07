import { create } from 'zustand';

import { type GenerateChip, toggleGenerateChip } from '~/domain/ai/generate';

// E6 · AI-генерація: the form lives here, not in the screen, so «Згенерувати ще раз» on E7 brings
// back the same request. It lasts until the app restarts. `remaining` is what the server last
// said is left today in the `create` limit, which generation, laying out and translation share.

export interface GenerateProduct {
  // `p:<id>` for a catalogue product, the name otherwise.
  key: string;
  name: string;
}

interface GenerateState {
  prompt: string;
  chips: GenerateChip[];
  useTastes: boolean;
  products: GenerateProduct[];
  remaining: number | null;
  // A fresh form; C5 passes its products.
  start: (products: GenerateProduct[]) => void;
  setPrompt: (prompt: string) => void;
  toggleChip: (chip: GenerateChip) => void;
  setUseTastes: (useTastes: boolean) => void;
  removeProduct: (key: string) => void;
  setRemaining: (remaining: number) => void;
}

export const useGenerateStore = create<GenerateState>()(set => ({
  prompt: '',
  chips: [],
  useTastes: true,
  products: [],
  remaining: null,
  start: products => set({ prompt: '', chips: [], useTastes: true, products }),
  setPrompt: prompt => set({ prompt }),
  toggleChip: chip => set(state => ({ chips: toggleGenerateChip(state.chips, chip) })),
  setUseTastes: useTastes => set({ useTastes }),
  removeProduct: key =>
    set(state => ({ products: state.products.filter(product => product.key !== key) })),
  setRemaining: remaining => set({ remaining }),
}));
