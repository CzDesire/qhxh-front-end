import { describe, expect, it } from 'vitest';
import {
  calendarDayEpoch,
  distributionBandText,
  ieltsSkillLabel,
  inboxReasonLabel,
  isValidTeacherBand,
  teacherBandError,
  teacherScoreValue,
} from './ieltsExam';

describe('inboxReasonLabel', () => {
  it('maps the four contract reasons', () => {
    expect(inboxReasonLabel('new')).toBe('新交卷');
    expect(inboxReasonLabel('score_failed')).toBe('判分失败');
    expect(inboxReasonLabel('voice_invalid')).toBe('录音无效');
    expect(inboxReasonLabel('writing_below_6')).toBe('写作低于 6.0');
  });

  it('keeps unknown values and falls back for empty', () => {
    expect(inboxReasonLabel('other')).toBe('other');
    expect(inboxReasonLabel(null)).toBe('待看');
  });
});

describe('calendarDayEpoch', () => {
  it('builds local start and end of day', () => {
    const start = calendarDayEpoch('2026-10-19', false);
    const end = calendarDayEpoch('2026-10-19', true);
    expect(start).toBe(new Date(2026, 9, 19, 0, 0, 0, 0).getTime());
    expect(end).toBe(new Date(2026, 9, 19, 23, 59, 59, 999).getTime());
  });

  it('rejects malformed and impossible dates', () => {
    expect(calendarDayEpoch('', false)).toBeNull();
    expect(calendarDayEpoch('2026/10/19', false)).toBeNull();
    expect(calendarDayEpoch('2026-02-31', false)).toBeNull();
    expect(calendarDayEpoch('2026-13-01', true)).toBeNull();
  });
});

describe('isValidTeacherBand', () => {
  it('accepts half bands from 0 to 9 and empty', () => {
    for (const value of [0, 0.5, 6, 6.5, 9, null, undefined]) {
      expect(isValidTeacherBand(value)).toBe(true);
    }
  });

  it('rejects out of range and non-half values', () => {
    expect(isValidTeacherBand(9.5)).toBe(false);
    expect(isValidTeacherBand(-0.5)).toBe(false);
    expect(isValidTeacherBand(6.25)).toBe(false);
    expect(isValidTeacherBand(Number.NaN)).toBe(false);
    expect(teacherBandError(6.3)).not.toBeNull();
    expect(teacherBandError(6.5)).toBeNull();
  });
});

describe('teacherScoreValue', () => {
  it('reads flat and {band} shapes without inventing values', () => {
    expect(teacherScoreValue(7)).toBe(7);
    expect(teacherScoreValue({ band: 6.5 })).toBe(6.5);
    expect(teacherScoreValue({ band: null })).toBeNull();
    expect(teacherScoreValue(undefined)).toBeNull();
    expect(teacherScoreValue('6.5')).toBeNull();
  });
});

describe('distribution labels', () => {
  it('maps the four skills and keeps unknown values', () => {
    expect(ieltsSkillLabel('listening')).toBe('听力');
    expect(ieltsSkillLabel('reading')).toBe('阅读');
    expect(ieltsSkillLabel('writing')).toBe('写作');
    expect(ieltsSkillLabel('speaking')).toBe('口语');
    expect(ieltsSkillLabel('other')).toBe('other');
    expect(ieltsSkillLabel(null)).toBe('-');
  });

  it('shows a dash for missing bands instead of zero', () => {
    expect(distributionBandText(6.5)).toBe('6.5');
    expect(distributionBandText(6)).toBe('6');
    expect(distributionBandText(null)).toBe('—');
    expect(distributionBandText(undefined)).toBe('—');
    expect(distributionBandText(Number.NaN)).toBe('—');
  });
});
