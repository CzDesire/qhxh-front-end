import { useEffect, useRef, useState } from 'react';
import { Button, Stack, Text } from '@astryxdesign/core';
import { countdownVisible, formatRemain, remainMs } from './clock';
import './exam.css';
import { hasWarn10, markWarn10 } from './outbox';
import type { ExamClock, ExamFont, ExamSaveState } from './types';

const TEN_MINUTES_MS = 600_000;

export interface ExamTopBarProps {
  attemptId: string;
  clock: ExamClock | null;
  fetchedAt: number | null;
  saveState: ExamSaveState;
  font: ExamFont;
  onFontChange: (font: ExamFont) => void;
  volume: number;
  onVolumeChange: (volume: number) => void;
  showVolume: boolean;
  narrowViewport: boolean;
}

function saveLabel(saveState: ExamSaveState): string {
  if (saveState === 'sealed') return '已交卷';
  if (saveState === 'pending') return '等待网络，答案暂存在本机';
  return '已保存';
}

function phaseLabel(clock: ExamClock | null): string | null {
  if (!clock || !countdownVisible(clock)) return null;
  if (clock.playbackPhase === 'review' || clock.section === 'listening_review') return '检查时间';
  if (clock.section === 'listening') return '正在播放';
  return null;
}

function readRemain(clock: ExamClock | null, fetchedAt: number | null): number | null {
  if (!clock || fetchedAt == null || !countdownVisible(clock)) return null;
  try {
    return remainMs(clock, fetchedAt);
  } catch {
    return null;
  }
}

export function ExamTopBar({
  attemptId,
  clock,
  fetchedAt,
  saveState,
  font,
  onFontChange,
  volume,
  onVolumeChange,
  showVolume,
  narrowViewport,
}: ExamTopBarProps) {
  const [tick, setTick] = useState(0);
  const [tenMinute, setTenMinute] = useState(false);
  const [armed, setArmed] = useState(false);
  const warnedRef = useRef(false);
  const prevRemainRef = useRef<number | null>(null);
  const section = clock?.section ?? null;

  useEffect(() => {
    const id = window.setInterval(() => setTick((value) => value + 1), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    let cancelled = false;
    warnedRef.current = false;
    prevRemainRef.current = null;
    setTenMinute(false);
    setArmed(false);
    if (section !== 'reading' && section !== 'writing') return;
    void hasWarn10(attemptId, section)
      .then((already) => {
        if (cancelled) return;
        warnedRef.current = already;
        setArmed(true);
      })
      .catch(() => {
        if (cancelled) return;
        setArmed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [attemptId, section]);

  useEffect(() => {
    if (!armed || (section !== 'reading' && section !== 'writing')) return;
    const remain = readRemain(clock, fetchedAt);
    if (remain == null) return;
    const prev = prevRemainRef.current;
    prevRemainRef.current = remain;
    if (warnedRef.current || prev == null) return;
    if (prev >= TEN_MINUTES_MS && remain < TEN_MINUTES_MS) {
      warnedRef.current = true;
      setTenMinute(true);
      void markWarn10(attemptId, section);
    }
  }, [armed, attemptId, clock, fetchedAt, section, tick]);

  const remain = readRemain(clock, fetchedAt);
  const label = phaseLabel(clock);
  const urgent =
    remain != null && remain < TEN_MINUTES_MS && (section === 'reading' || section === 'writing');
  const percent = Math.round(Math.min(1, Math.max(0, volume)) * 100);

  return (
    <Stack gap={3} padding={3} style={{ background: 'var(--color-background-surface)' }}>
      <Stack direction="horizontal" gap={3} hAlign="between" vAlign="center" wrap="wrap">
        <Stack direction="horizontal" gap={3} vAlign="center" wrap="wrap">
          {label ? <Text type="label">{label}</Text> : null}
          {remain != null ? (
            <Text
              type="body"
              hasTabularNumbers
              style={urgent ? { color: 'var(--color-warning)' } : undefined}
            >
              {formatRemain(remain)}
            </Text>
          ) : null}
          <Text type="supporting" role="status">
            {saveLabel(saveState)}
          </Text>
          {tenMinute ? (
            <Text type="body" role="status">
              还剩 10 分钟
            </Text>
          ) : null}
          {narrowViewport ? <Text type="supporting">请使用电脑</Text> : null}
        </Stack>
        <Stack direction="horizontal" gap={2} vAlign="center" wrap="wrap">
          <Button
            label="标准字号"
            variant={font === 'md' ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => onFontChange('md')}
          />
          <Button
            label="大字号"
            variant={font === 'lg' ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => onFontChange('lg')}
          />
          {showVolume ? (
            <Button
              label="减小音量"
              variant="secondary"
              size="sm"
              onClick={() => onVolumeChange(Math.max(0, volume - 0.1))}
            />
          ) : null}
          {showVolume ? (
            <Text type="supporting" hasTabularNumbers>
              {`音量 ${percent}`}
            </Text>
          ) : null}
          {showVolume ? (
            <Button
              label="增大音量"
              variant="secondary"
              size="sm"
              onClick={() => onVolumeChange(Math.min(1, volume + 0.1))}
            />
          ) : null}
        </Stack>
      </Stack>
    </Stack>
  );
}
