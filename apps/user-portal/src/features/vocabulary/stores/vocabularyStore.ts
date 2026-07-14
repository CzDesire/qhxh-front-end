import { create } from 'zustand';

interface VocabularyState {
  currentBookId: number | null;
  setCurrentBookId: (id: number) => void;
}

export const useVocabularyStore = create<VocabularyState>((set) => ({
  currentBookId: null,
  setCurrentBookId: (id) => set({ currentBookId: id }),
}));
