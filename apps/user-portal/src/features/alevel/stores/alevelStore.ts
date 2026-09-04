import { create } from 'zustand';
import type { AlevelSubject } from '@qhxh/types';

interface AlevelState {
  currentPaperId: number | null;
  preferredSubject: AlevelSubject | string;
  setCurrentPaperId: (id: number | null) => void;
  setPreferredSubject: (subject: AlevelSubject | string) => void;
}

export const useAlevelStore = create<AlevelState>((set) => ({
  currentPaperId: null,
  preferredSubject: 'math',
  setCurrentPaperId: (id) => set({ currentPaperId: id }),
  setPreferredSubject: (subject) => set({ preferredSubject: subject }),
}));
