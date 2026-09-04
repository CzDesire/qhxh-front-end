import { describe, expect, it } from 'vitest';
import {
  asNumber,
  formatScore,
  normalizePracticeReport,
  normalizeSetDetail,
  normalizeSetListItem,
  setDisplayTitle,
} from './score';
import type { IeltsSetDetail, IeltsSetListItem } from '@qhxh/types';

describe('ielts score helpers', () => {
  it('coerces Jackson BigDecimal strings', () => {
    expect(asNumber('0.00')).toBe(0);
    expect(asNumber('7.50')).toBe(7.5);
    expect(asNumber(6.5)).toBe(6.5);
    expect(asNumber(null)).toBeNull();
    expect(asNumber('')).toBeNull();
    expect(formatScore('0.00')).toBe('0.0');
    expect(formatScore(undefined)).toBe('—');
  });

  it('normalizes list items so toFixed-safe numbers are used', () => {
    const row = normalizeSetListItem({
      setId: '1',
      date: '',
      weekday: '',
      examType: 'A类',
      region: '中国大陆',
      difficulty: 3,
      overallStatus: 'completed',
      isFree: true,
      userScore: '0.00' as unknown as number,
      subjects: [
        {
          subject: 'listening',
          questionCount: 3,
          durationMinutes: 30,
          status: 'completed',
          score: '0.00' as unknown as number,
        },
      ],
    } as IeltsSetListItem);

    expect(row.userScore).toBe(0);
    expect(row.subjects[0].score).toBe(0);
    expect(row.userScore?.toFixed(1)).toBe('0.0');
    expect(row.subjects[0].score?.toFixed(1)).toBe('0.0');
  });

  it('fills missing history so locked set detail does not crash on .length', () => {
    const detail = normalizeSetDetail({
      setId: '2',
      title: 'Cambridge 18 Test 2',
      date: '',
      weekday: '',
      examType: 'A类',
      region: '中国大陆',
      difficulty: 3,
      subjects: [],
      locked: true,
    } as unknown as IeltsSetDetail);

    expect(detail.history).toEqual([]);
    expect(detail.history.length).toBe(0);
    expect(detail.overallProgress).toBe(0);
    expect(detail.difficultyLabel).toBe('中等');
    expect(detail.subjects).toEqual([]);
  });

  it('prefers Cambridge title over empty date', () => {
    expect(
      setDisplayTitle({
        title: 'Cambridge 18 Test 1',
        setNo: 'C18T1',
        date: '',
      }),
    ).toBe('Cambridge 18 Test 1');
  });

  it('normalizes report subjects whether array or map', () => {
    const fromMap = normalizePracticeReport({
      recordId: 1,
      setId: '1',
      title: 'Cambridge 18 Test 1',
      generatedAt: '',
      totalScore: '2' as unknown as number,
      bandScore: '6.0' as unknown as number,
      durationSeconds: 90,
      subjects: { listening: { correct: 2, total: 3 } } as unknown as [],
      knowledgePoints: [],
      wrongQuestions: [],
    });
    expect(fromMap.subjects).toHaveLength(1);
    expect(fromMap.subjects[0].subject).toBe('listening');
    expect(fromMap.totalScore).toBe(2);
  });
});
