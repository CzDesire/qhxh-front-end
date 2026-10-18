import { useEffect, useRef, useState } from 'react';
import { Button, Heading, Stack, Text } from '@astryxdesign/core';
import { formatRemain, remainMs } from './clock';
import type { ExamClock, ExamNextSection } from './types';

function nextLabel(next: ExamNextSection | null): string {
  if (next === 'reading') return '阅读';
  if (next === 'writing') return '写作';
  return '下一科';
}

export interface TransitionScreenProps {
  clock: ExamClock;
  fetchedAt: number;
  onContinue?: () => void;
  onElapsed?: () => void;
}

/** 15s handoff. The number comes only from transitionDeadline via remainMs. */
export function TransitionScreen({
  clock,
  fetchedAt,
  onContinue,
  onElapsed,
}: TransitionScreenProps) {
  const [tick, setTick] = useState(0);
  const elapsedRef = useRef(false);
  const onElapsedRef = useRef(onElapsed);
  onElapsedRef.current = onElapsed;

  useEffect(() => {
    const id = window.setInterval(() => setTick((value) => value + 1), 250);
    return () => window.clearInterval(id);
  }, []);

  let remain = 0;
  try {
    remain = remainMs(clock, fetchedAt);
  } catch {
    remain = 0;
  }

  useEffect(() => {
    if (typeof clock.transitionDeadline !== 'number') return;
    if (remain > 0 || elapsedRef.current) return;
    elapsedRef.current = true;
    onElapsedRef.current?.();
  }, [clock.transitionDeadline, remain, tick]);

  return (
    <Stack gap={3}>
      <Heading level={1}>请准备进入{nextLabel(clock.nextSection)}</Heading>
      <Text type="body" hasTabularNumbers>
        {formatRemain(remain)}
      </Text>
      <Button label="继续" variant="primary" onClick={onContinue} />
    </Stack>
  );
}
