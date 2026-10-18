import { useEffect, useRef } from 'react';
import { Button, Stack, Text } from '@astryxdesign/core';

export interface SoundcheckProps {
  /** URL from GET /exams/soundcheck. Not a paper audio URL. */
  url: string;
}

/** Plays only the URL the caller passes in. */
export function Soundcheck({ url }: SoundcheckProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const urlRef = useRef(url);
  urlRef.current = url;

  useEffect(() => {
    return () => {
      const audio = audioRef.current;
      audioRef.current = null;
      if (!audio) return;
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    };
  }, []);

  return (
    <Stack gap={2}>
      <Text type="supporting">试音</Text>
      <Button
        label="播放试音"
        variant="secondary"
        onClick={() => {
          const next = urlRef.current;
          if (!next) return;
          const audio = audioRef.current ?? new Audio();
          audioRef.current = audio;
          audio.src = next;
          void audio.play();
        }}
      />
    </Stack>
  );
}
