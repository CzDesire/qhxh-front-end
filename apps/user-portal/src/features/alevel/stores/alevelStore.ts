import { create } from 'zustand';

interface AlevelState {
  currentPaperId: number | null;
  setCurrentPaperId: (id: number) => void;
}

export const useAlevelStore = create<AlevelState>((set) => ({
  currentPaperId: null,
  setCurrentPaperId: (id) => set({ currentPaperId: id }),
}));
