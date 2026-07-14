import { useRef, useState, useEffect } from 'react';
import { Howl } from 'howler';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Stack } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { Play, Pause } from 'lucide-react';

interface AudioPlayerProps {
  src: string;
  style?: React.CSSProperties;
}

export function AudioPlayer({ src, style }: AudioPlayerProps) {
  const howlRef = useRef<Howl | null>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    howlRef.current = new Howl({
      src: [src],
      html5: true,
      onend: () => setPlaying(false),
    });
    return () => {
      howlRef.current?.unload();
    };
  }, [src]);

  useEffect(() => {
    const id = setInterval(() => {
      if (howlRef.current) {
        const seek = howlRef.current.seek() || 0;
        const duration = howlRef.current.duration() || 1;
        setProgress((seek / duration) * 100);
      }
    }, 500);
    return () => clearInterval(id);
  }, []);

  const toggle = () => {
    if (!howlRef.current) return;
    if (playing) howlRef.current.pause();
    else howlRef.current.play();
    setPlaying(!playing);
  };

  return (
    <Card padding={3} style={style}>
      <Stack direction="horizontal" gap={3} vAlign="center">
        <Button
          variant="secondary"
          size="md"
          isIconOnly
          label={playing ? '暂停' : '播放'}
          onClick={toggle}
          icon={
            playing ? (
              <Pause style={{ width: 16, height: 16 }} />
            ) : (
              <Play style={{ width: 16, height: 16 }} />
            )
          }
        />
        <div
          style={{
            flex: 1,
            height: 8,
            overflow: 'hidden',
            borderRadius: '9999px',
            backgroundColor: 'var(--color-gray-200)',
          }}
        >
          <div
            style={{
              height: '100%',
              borderRadius: '9999px',
              backgroundColor: 'var(--color-text-primary)',
              transition: 'width 200ms cubic-bezier(0.175, 0.885, 0.32, 1.1)',
              width: `${progress}%`,
            }}
          />
        </div>
        <Text type="supporting" style={{ width: 40, textAlign: 'end' }}>
          {Math.round(progress)}%
        </Text>
      </Stack>
    </Card>
  );
}
