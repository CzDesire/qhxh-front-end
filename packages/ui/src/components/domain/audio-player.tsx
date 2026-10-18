import { useRef, useState, useEffect, useCallback } from 'react';
import { Howl } from 'howler';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Stack } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { Play, Pause, Volume2, VolumeX, RotateCcw, RotateCw } from 'lucide-react';
import { audioSourcesIdentity } from './audio-source';

export { audioSourceIdentity, audioSourcesIdentity } from './audio-source';

const RATES = [0.5, 0.75, 1, 1.25, 1.5] as const;

interface AudioPlayerProps {
  src?: string | null;
  fallbackSrc?: string | null;
  initialSeek?: number;
  seekTo?: number | null;
  paused?: boolean;
  onProgress?: (seconds: number) => void;
  /** 加载或播放失败。报告页用来重新拉取签名地址，不写入本地存储。 */
  onError?: () => void;
  ratesEnabled?: boolean;
  style?: React.CSSProperties;
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function AudioPlayer({
  src,
  fallbackSrc,
  initialSeek = 0,
  seekTo,
  paused = false,
  onProgress,
  onError,
  ratesEnabled = true,
  style,
}: AudioPlayerProps) {
  const howlRef = useRef<Howl | null>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [rateIndex, setRateIndex] = useState(2);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const trackRef = useRef<HTMLDivElement>(null);
  const playingRef = useRef(playing);
  const pausedRef = useRef(paused);
  playingRef.current = playing;
  pausedRef.current = paused;
  const sources = [src, fallbackSrc].filter((s): s is string => Boolean(s && String(s).trim()));
  const sourceIdentity = audioSourcesIdentity(sources);
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;

  useEffect(() => {
    if (!sourceIdentity) {
      howlRef.current?.unload();
      howlRef.current = null;
      setPlaying(false);
      setProgress(0);
      setDuration(0);
      return;
    }
    const shouldResume =
      (playingRef.current || Boolean(howlRef.current?.playing())) && !pausedRef.current;
    let alive = true;
    const howl = new Howl({
      src: sources,
      html5: true,
      format: ['mp3'],
      preload: true,
      onload: () => {
        setDuration(howl.duration() || 0);
        if (initialSeek > 0) {
          howl.seek(initialSeek);
        }
        if (shouldResume) {
          howl.play();
          setPlaying(true);
        }
      },
      onloaderror: () => {
        setPlaying(false);
        setDuration(0);
        if (alive) onErrorRef.current?.();
      },
      onplayerror: () => {
        setPlaying(false);
        if (alive) onErrorRef.current?.();
      },
      onend: () => setPlaying(false),
    });
    howlRef.current = howl;
    howl.rate(RATES[rateIndex]);

    return () => {
      alive = false;
      howl.unload();
      howlRef.current = null;
    };
    // recreate only when the underlying file changes, not when OSS query string rotates
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sourceIdentity]);

  useEffect(() => {
    howlRef.current?.rate(RATES[rateIndex]);
  }, [rateIndex]);

  useEffect(() => {
    const howl = howlRef.current;
    if (!howl || seekTo == null || !Number.isFinite(seekTo)) return;
    if (howl.state() !== 'loaded') return;
    howl.seek(Math.max(0, seekTo));
  }, [seekTo]);

  useEffect(() => {
    howlRef.current?.volume(muted ? 0 : volume);
  }, [volume, muted]);

  useEffect(() => {
    const howl = howlRef.current;
    if (!howl) return;
    if (paused && howl.playing()) {
      howl.pause();
      setPlaying(false);
    }
  }, [paused]);

  useEffect(() => {
    const id = window.setInterval(() => {
      const howl = howlRef.current;
      if (!howl) return;
      const seek = (howl.seek() as number) || 0;
      const dur = howl.duration() || 1;
      setProgress((seek / dur) * 100);
      setDuration(dur);
      onProgress?.(seek);
    }, 500);
    return () => window.clearInterval(id);
  }, [onProgress]);

  const toggle = useCallback(() => {
    const howl = howlRef.current;
    if (!howl) return;
    if (playing) {
      howl.pause();
      setPlaying(false);
    } else {
      howl.play();
      setPlaying(true);
    }
  }, [playing]);

  const handleSeek = (event: React.MouseEvent<HTMLDivElement>) => {
    const howl = howlRef.current;
    const track = trackRef.current;
    if (!howl || !track) return;
    const rect = track.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    const dur = howl.duration() || 0;
    howl.seek(ratio * dur);
    setProgress(ratio * 100);
  };

  const cycleRate = () => {
    if (!ratesEnabled) return;
    setRateIndex((prev) => (prev + 1) % RATES.length);
  };

  const skip = (delta: number) => {
    const howl = howlRef.current;
    if (!howl) return;
    const dur = howl.duration() || 0;
    const next = Math.min(dur, Math.max(0, ((howl.seek() as number) || 0) + delta));
    howl.seek(next);
    if (dur > 0) setProgress((next / dur) * 100);
  };

  const currentSeconds = duration > 0 ? (progress / 100) * duration : 0;

  if (sources.length === 0) {
    return (
      <Card padding={3} style={style}>
        <Text type="supporting">本题暂无音频，可直接看题作答。</Text>
      </Card>
    );
  }

  return (
    <Card padding={3} style={style}>
      <Stack gap={3}>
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
            ref={trackRef}
            role="slider"
            aria-label="播放进度"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress)}
            tabIndex={0}
            onClick={handleSeek}
            onKeyDown={(event) => {
              if (event.key === 'ArrowLeft') {
                event.preventDefault();
                skip(-5);
              } else if (event.key === 'ArrowRight') {
                event.preventDefault();
                skip(5);
              }
            }}
            style={{
              flex: 1,
              height: 8,
              overflow: 'hidden',
              borderRadius: '9999px',
              backgroundColor: 'var(--color-gray-200)',
              cursor: 'pointer',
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
          <Text
            type="supporting"
            style={{ minWidth: 88, textAlign: 'end', fontVariantNumeric: 'tabular-nums' }}
          >
            {formatTime(currentSeconds)} / {formatTime(duration)}
          </Text>
        </Stack>
        <Stack direction="horizontal" gap={2} vAlign="center" hAlign="between">
          <Stack direction="horizontal" gap={2} vAlign="center">
            <Button
              variant="ghost"
              size="sm"
              isIconOnly
              label={muted ? '取消静音' : '静音'}
              onClick={() => setMuted((m) => !m)}
              icon={
                muted ? (
                  <VolumeX style={{ width: 14, height: 14 }} />
                ) : (
                  <Volume2 style={{ width: 14, height: 14 }} />
                )
              }
            />
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              aria-label="音量"
              value={muted ? 0 : volume}
              onChange={(e) => {
                const v = Number(e.target.value);
                setVolume(v);
                if (v > 0) setMuted(false);
              }}
              style={{ width: 72 }}
            />
            <Button
              variant="ghost"
              size="sm"
              label="-10s"
              onClick={() => skip(-10)}
              icon={<RotateCcw style={{ width: 12, height: 12 }} />}
            />
            <Button
              variant="ghost"
              size="sm"
              label="+10s"
              onClick={() => skip(10)}
              icon={<RotateCw style={{ width: 12, height: 12 }} />}
            />
          </Stack>
          {ratesEnabled ? (
            <Button variant="ghost" size="sm" label={`${RATES[rateIndex]}x`} onClick={cycleRate} />
          ) : (
            <Text type="supporting">1.0x</Text>
          )}
        </Stack>
      </Stack>
    </Card>
  );
}
