import { useIeltsReport } from './useIeltsReport';

/** @deprecated 使用 useIeltsReport */
export function useReport(recordId: number) {
  return useIeltsReport(recordId);
}
