import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BusinessError } from '@qhxh/api';
import { describe, expect, it } from 'vitest';
import {
  EXAM_WRITING_SAVED_NOTICE,
  PORTRAIT_EMPTY_COPY,
  epochText,
  examActionErrorMessage,
  examProfileBody,
  examScoreEntries,
  formatEpochMs,
  parseTargetBand,
  parseTargetExamDate,
  portraitCurrentLines,
  portraitHasScores,
  portraitTargetView,
  speakingBandText,
  speakingCriterionLines,
  speakingMetricLines,
  speakingPartLabel,
  speakingRecordings,
  speakingVoiceByPartLines,
  speakingVoiceText,
  teacherEstimateBySkill,
  teacherNoteViews,
  teacherWritingCriteria,
  writingBandText,
  writingCriterionLines,
  writingNoticeText,
  writingSuggestions,
} from './display';

const TEST_DIR = 'src/features/ielts/exam';

/**
 * jsdom 下 import.meta.url 不是 file scheme，不能直接交给 readFileSync。
 * 优先 file URL，否则按测试工作目录解析；不依赖 import.meta.url 的 scheme。
 */
function readSource(relative: string): string {
  const here = import.meta.url;
  if (typeof here === 'string' && here.startsWith('file:')) {
    return readFileSync(fileURLToPath(new URL(relative, here)), 'utf8');
  }
  const candidates = [
    resolve(process.cwd(), TEST_DIR, relative),
    resolve(process.cwd(), 'apps/user-portal', TEST_DIR, relative),
  ];
  for (const candidate of candidates) {
    if (existsSync(candidate)) return readFileSync(candidate, 'utf8');
  }
  throw new Error(`source not found: ${relative}`);
}

describe('writing report display', () => {
  it('shows the server writing notice as-is', () => {
    const notice = '作文已保存，评分开放后出现在本页';
    expect(
      writingNoticeText({
        writingNotice: notice,
        scores: { writing: null, writingState: 'deferred' },
      }),
    ).toBe(notice);
    expect(
      writingNoticeText({
        writingNotice: '服务端另一句',
        scores: { writing: 6.5, writingState: 'scored' },
      }),
    ).toBe('服务端另一句');
  });

  it('uses the fixed sentence only when writing is null and deferred', () => {
    expect(
      writingNoticeText({
        writingNotice: null,
        scores: { writing: null, writingState: 'deferred' },
      }),
    ).toBe(EXAM_WRITING_SAVED_NOTICE);
    expect(
      writingNoticeText({
        writingNotice: '   ',
        scores: { writing: null, writingState: 'deferred' },
      }),
    ).toBe(EXAM_WRITING_SAVED_NOTICE);
    expect(
      writingNoticeText({
        writingNotice: null,
        scores: { writing: 6.5, writingState: 'scored' },
      }),
    ).toBeNull();
    expect(
      writingNoticeText({
        writingNotice: null,
        scores: { writing: null, writingState: 'scoring' },
      }),
    ).toBeNull();
    expect(
      writingNoticeText({
        writingNotice: null,
        scores: { writing: null, writingState: 'failed' },
      }),
    ).toBeNull();
  });

  it('does not show 0 or 判分中 in place of an unpublished writing score', () => {
    expect(
      examScoreEntries({
        listening: 7,
        reading: 6.5,
        writing: null,
        speaking: null,
        overall: null,
      }),
    ).toEqual([
      { label: '听力', value: '7' },
      { label: '阅读', value: '6.5' },
      { label: '写作', value: '未评分' },
    ]);
    expect(
      examScoreEntries({
        listening: null,
        reading: null,
        writing: 0,
        speaking: null,
        overall: null,
      }),
    ).toEqual([]);
  });

  it('names the four criteria and does not average them', () => {
    expect(
      writingCriterionLines(
        {
          taskAchievement: 4,
          coherenceCohesion: 6,
          lexicalResource: 6,
          grammaticalRange: 6,
        },
        1,
      ),
    ).toEqual([
      { key: 'taskAchievement', label: '任务完成', value: '4' },
      { key: 'coherenceCohesion', label: '连贯衔接', value: '6' },
      { key: 'lexicalResource', label: '词汇资源', value: '6' },
      { key: 'grammaticalRange', label: '语法', value: '6' },
    ]);
    expect(
      writingCriterionLines(
        {
          taskResponse: 7,
          coherenceCohesion: 6.5,
          lexicalResource: 6,
          grammaticalRange: 5.5,
        },
        2,
      )?.map((line) => line.label),
    ).toEqual(['任务回应', '连贯衔接', '词汇资源', '语法']);
    expect(
      writingCriterionLines(
        {
          taskAchievement: 9,
          coherenceCohesion: 6,
          lexicalResource: 6,
          grammaticalRange: 6,
        },
        2,
      ),
    ).toBeNull();
    expect(
      writingCriterionLines(
        {
          taskAchievement: 6,
          coherenceCohesion: 6,
          lexicalResource: 6,
        },
        1,
      ),
    ).toBeNull();
  });

  it('keeps the teacher band beside the AI score instead of replacing it', () => {
    expect(
      teacherEstimateBySkill({
        listening: 7,
        reading: null,
        writing: {
          band: 6,
          criteria: {
            taskAchievement: 4,
            coherenceCohesion: 8,
            lexicalResource: 8,
            grammaticalRange: 8,
          },
        },
        speaking: 0,
      }),
    ).toEqual({ listening: '7', writing: '6' });
  });

  it('shows only the teacher writing criteria the server sent', () => {
    expect(
      teacherWritingCriteria({
        band: 6,
        criteria: { taskAchievement: 6, grammaticalRange: 5.5 },
      }),
    ).toEqual([
      { key: 'taskAchievement', label: '任务完成', value: '6' },
      { key: 'grammaticalRange', label: '语法', value: '5.5' },
    ]);
    expect(teacherWritingCriteria({ band: 6 })).toEqual([]);
    expect(teacherWritingCriteria(6)).toEqual([]);
    expect(teacherWritingCriteria(null)).toEqual([]);
  });

  it('shows the server writing band and does not compute one', () => {
    expect(writingBandText({ band: 6.5 })).toBe('6.5');
    expect(writingBandText({ band: 7 })).toBe('7');
    expect(writingBandText({ band: 0 })).toBeNull();
    expect(writingBandText({})).toBeNull();
    expect(writingBandText(null)).toBeNull();
  });

  it('keeps suggestion quotes and categories from the server', () => {
    expect(
      writingSuggestions([
        { quote: 'the graph show', category: 'grammar' },
        { quote: 'However', category: 'cohesion' },
        { quote: '提到数据', category: 'custom' },
        { quote: '  ' },
      ]),
    ).toEqual([
      { quote: 'the graph show', category: '语法' },
      { quote: 'However', category: '衔接' },
      { quote: '提到数据', category: 'custom' },
    ]);
    expect(writingSuggestions(null)).toEqual([]);
  });
});

describe('portrait and target', () => {
  it('treats empty or score-less portraits as not ready', () => {
    expect(PORTRAIT_EMPTY_COPY).toBe('完成一场考试后生成');
    expect(portraitHasScores({ empty: true })).toBe(false);
    expect(portraitHasScores({ empty: false })).toBe(false);
    expect(
      portraitHasScores({
        empty: false,
        current: { listening: null, reading: null, writing: null, speaking: null, overall: null },
      }),
    ).toBe(false);
    expect(
      portraitHasScores({
        current: { listening: 7, reading: null, writing: null, speaking: null, overall: null },
      }),
    ).toBe(true);
  });

  it('shows server bands and does not average a total', () => {
    expect(
      portraitCurrentLines({
        listening: 6,
        reading: 7,
        writing: null,
        speaking: null,
        overall: null,
        overallText: '口语未考',
      }),
    ).toEqual([
      { key: 'listening', label: '听力', value: '6' },
      { key: 'reading', label: '阅读', value: '7' },
      { key: 'writing', label: '写作', value: '暂缺' },
      { key: 'speaking', label: '口语', value: '暂缺' },
      { key: 'overall', label: '总分', value: '口语未考' },
    ]);
    expect(
      portraitCurrentLines({
        listening: 6,
        reading: 7,
        writing: 6,
        speaking: 6,
        overall: 6.5,
        overallText: '口语未考',
      }).find((line) => line.key === 'overall')?.value,
    ).toBe('6.5');
  });

  it('accepts only half bands from 4.0 to 9.0 and does not build an invalid body', () => {
    expect(parseTargetBand('')).toBeNull();
    expect(parseTargetBand('4.0')).toBe(4);
    expect(parseTargetBand('6.5')).toBe(6.5);
    expect(parseTargetBand('7')).toBe(7);
    expect(parseTargetBand('9.0')).toBe(9);
    expect(parseTargetBand('6.3')).toBeUndefined();
    expect(parseTargetBand('3.5')).toBeUndefined();
    expect(parseTargetBand('9.5')).toBeUndefined();
    expect(parseTargetBand('4.25')).toBeUndefined();
    expect(parseTargetBand('7.0分')).toBeUndefined();
    expect(parseTargetExamDate('')).toBeNull();
    expect(parseTargetExamDate('2026-10-19')).toBe('2026-10-19');
    expect(parseTargetExamDate('2024-02-29')).toBe('2024-02-29');
    expect(parseTargetExamDate('2026-02-31')).toBeUndefined();
    expect(parseTargetExamDate('2026-02-29')).toBeUndefined();
    expect(parseTargetExamDate('2026/02/01')).toBeUndefined();
    expect(parseTargetExamDate('2026-2-1')).toBeUndefined();
    expect(parseTargetExamDate('1760000000000')).toBeUndefined();
    expect(examProfileBody('6.5', '2026-10-19')).toEqual({
      targetBand: 6.5,
      targetExamDate: '2026-10-19',
    });
    expect(examProfileBody('', '')).toEqual({ targetBand: null, targetExamDate: null });
    expect(examProfileBody('6.3', '2026-10-19')).toBeNull();
    expect(examProfileBody('6.5', '2026-02-31')).toBeNull();
  });

  it('shows server target gaps without computing them', () => {
    expect(
      portraitTargetView({
        band: 7,
        examDate: '2026-12-01',
        gaps: { listening: 1.5, reading: -0.5, writing: null, speaking: 2 },
      }),
    ).toEqual({
      band: '7',
      examDate: '2026-12-01',
      gaps: [
        { key: 'listening', label: '听力', value: '1.5' },
        { key: 'reading', label: '阅读', value: '-0.5' },
        { key: 'speaking', label: '口语', value: '2' },
      ],
    });
    expect(portraitTargetView(null)).toEqual({ band: null, examDate: null, gaps: [] });
  });
});

describe('epoch notes and action errors', () => {
  it('formats teacher note time from epoch ms and ignores date strings', () => {
    const ms = 1_760_752_800_000;
    expect(teacherNoteViews([{ teacherName: '王老师', updatedAt: ms, body: '看连接词' }])).toEqual([
      { name: '王老师', time: formatEpochMs(ms), body: '看连接词' },
    ]);
    expect(
      teacherNoteViews([
        { teacherName: '王老师', createdAt: '2026-10-19T00:00:00.000Z', body: '看连接词' },
      ]),
    ).toEqual([{ name: '王老师', time: null, body: '看连接词' }]);
    expect(epochText('2026-10-19')).toBeNull();
  });

  it('surfaces the server message for pin and rescore conflicts', () => {
    expect(examActionErrorMessage(new BusinessError(40911, '未出分，不能标计入水平'))).toBe(
      '未出分，不能标计入水平',
    );
    expect(examActionErrorMessage(new BusinessError(42901, '重新判分已用过'))).toBe(
      '重新判分已用过',
    );
    expect(examActionErrorMessage(new BusinessError(40903, '试考或已作废，不能标记计入水平'))).toBe(
      '试考或已作废，不能标记计入水平',
    );
    expect(examActionErrorMessage(new BusinessError(40908, '当前状态不允许这个动作'))).toBe(
      '当前状态不允许这个动作',
    );
    expect(examActionErrorMessage(new Error('network'))).toBeNull();
  });

  it('does not call Date.parse for exam times', () => {
    const display = readSource('./display.ts');
    const report = readSource('../../../pages/ielts/ExamReportPage.tsx');
    const portrait = readSource('../../../pages/ielts/ExamPortraitPage.tsx');
    expect(display.includes('Date.parse')).toBe(false);
    expect(report.includes('Date.parse')).toBe(false);
    expect(portrait.includes('Date.parse')).toBe(false);
    expect(report.includes('localStorage')).toBe(false);
    expect(portrait.includes('localStorage')).toBe(false);
    expect(report.includes('hideSeek')).toBe(false);
  });
});

describe('speaking report display', () => {
  it('maps the four criteria and omits missing or zero values', () => {
    expect(
      speakingCriterionLines({
        fluencyCoherence: 6.5,
        lexicalResource: 7,
        grammaticalRange: null,
        pronunciation: 0,
      }),
    ).toEqual([
      { key: 'fluencyCoherence', label: '流利与连贯', value: '6.5' },
      { key: 'lexicalResource', label: '词汇资源', value: '7' },
    ]);
    expect(speakingCriterionLines(null)).toEqual([]);
  });

  it('uses only the server band and does not show zero', () => {
    expect(speakingBandText({ band: 6.5 })).toBe('6.5');
    expect(speakingBandText({ band: '7.0' })).toBe('7.0');
    expect(speakingBandText({ band: 0 })).toBeNull();
    expect(speakingBandText({ band: null })).toBeNull();
    expect(speakingBandText(null)).toBeNull();
  });

  it('formats metrics only when the server sent them', () => {
    expect(
      speakingMetricLines({
        wordsPerMinute: 132,
        maxPauseMs: 2400,
        fillerCount: 5,
      }),
    ).toEqual([
      { key: 'wordsPerMinute', label: '语速', value: '132 词/分钟' },
      { key: 'maxPauseMs', label: '最长停顿', value: '2.4 秒' },
      { key: 'fillerCount', label: '填充词', value: '5 次' },
    ]);
    expect(speakingMetricLines({ wordsPerMinute: null, maxPauseMs: 0 })).toEqual([]);
    expect(speakingMetricLines(undefined)).toEqual([]);
  });

  it('formats total and per-part voice without zero placeholders', () => {
    expect(speakingVoiceText(125_000)).toBe('2分5秒');
    expect(speakingVoiceText(0)).toBeNull();
    expect(speakingVoiceText(null)).toBeNull();
    expect(speakingVoiceByPartLines({ 1: 40_000, 2: 120_000, 3: 0 })).toEqual([
      { key: '1', label: 'Part 1', value: '0分40秒' },
      { key: '2', label: 'Part 2', value: '2分0秒' },
    ]);
    expect(speakingPartLabel('part2')).toBe('Part 2');
    expect(speakingPartLabel('3')).toBe('Part 3');
    expect(speakingPartLabel('warmup')).toBe('warmup');
  });

  it('keeps only recorded segments with a signed url', () => {
    expect(
      speakingRecordings([
        {
          questionId: '101',
          part: 1,
          qNo: 2,
          url: 'https://oss.example/a.mp3?Signature=x',
          durationMs: 30_000,
          voiceMs: 28_000,
          transcript: 'My hometown is...',
        },
        { questionId: '102', part: 1, qNo: 3, url: '', durationMs: 10_000 },
        null,
      ]),
    ).toEqual([
      {
        questionId: '101',
        part: 1,
        qNo: 2,
        url: 'https://oss.example/a.mp3?Signature=x',
        durationMs: 30_000,
        voiceMs: 28_000,
        transcript: 'My hometown is...',
      },
    ]);
    expect(speakingRecordings(undefined)).toEqual([]);
  });
});
