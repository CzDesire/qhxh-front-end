import { create } from 'zustand';

interface PracticeState {
  paperId: number | null;
  startAt: number | null;
  setPractice: (paperId: number) => void;
  clearPractice: () => void;
}

export const usePracticeStore = create<PracticeState>((set) => ({
  paperId: null,
  startAt: null,
  setPractice: (paperId) => set({ paperId, startAt: Date.now() }),
  clearPractice: () => set({ paperId: null, startAt: null }),
}));
