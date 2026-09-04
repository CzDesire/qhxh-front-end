import { create } from 'zustand';
import type { IeltsSubject } from '@qhxh/types';

interface PracticeState {
  setId: string | null;
  subject: IeltsSubject | null;
  part: number;
  startAt: number | null;
  answers: Record<string, unknown>;
  mockExam: boolean;
  setSession: (payload: {
    setId: string;
    subject: IeltsSubject;
    part?: number;
    mockExam?: boolean;
  }) => void;
  setAnswer: (questionId: number | string, value: unknown) => void;
  setAnswers: (answers: Record<string, unknown>) => void;
  setPart: (part: number) => void;
  clearSession: () => void;
}

export const usePracticeStore = create<PracticeState>((set) => ({
  setId: null,
  subject: null,
  part: 1,
  startAt: null,
  answers: {},
  mockExam: false,
  setSession: ({ setId, subject, part = 1, mockExam = false }) =>
    set((state) => {
      const same = state.setId === setId && state.subject === subject;
      return {
        setId,
        subject,
        part,
        mockExam,
        startAt: same && state.startAt ? state.startAt : Date.now(),
        answers: same ? state.answers : {},
      };
    }),
  setAnswer: (questionId, value) =>
    set((state) => ({
      answers: { ...state.answers, [String(questionId)]: value },
    })),
  setAnswers: (answers) => set({ answers }),
  setPart: (part) => set({ part }),
  clearSession: () =>
    set({
      setId: null,
      subject: null,
      part: 1,
      startAt: null,
      answers: {},
      mockExam: false,
    }),
}));
