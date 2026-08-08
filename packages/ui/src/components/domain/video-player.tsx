import { useCallback, useEffect, useRef, useState } from 'react';
import { Maximize, Minimize, Pause, Play, Volume2, VolumeX } from 'lucide-react';

const RATES = [0.5, 0.75, 1, 1.25, 1.5, 2] as const;

export interface VideoPlayerProps {
  src: string;
  poster?: string;
  /** 初始跳转秒数（进度恢复） */
  initialTime?: number;
  /** 试看上限秒数；undefined 表示不限 */
  trialSeconds?: number;
  autoPlay?: boolean;
  onTimeUpdate?: (seconds: number, duration: number) => void;
  onTrialEnd?: () => void;
  onEnded?: () => void;
  onError?: () => void;
  className?: string;
  style?: React.CSSProperties;
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function VideoPlayer({
  src,
  poster,
  initialTime = 0,
  trialSeconds,
  autoPlay = false,
  onTimeUpdate,
  onTrialEnd,
  onEnded,
  onError,
  className,
  style,
}: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const hideTimer = useRef<number | null>(null);
  const trialFired = useRef(false);
  const appliedInitial = useRef(false);

  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [rateIndex, setRateIndex] = useState(2);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [fullscreen, setFullscreen] = useState(false);
  const [error, setError] = useState(false);

  const limited = trialSeconds != null && trialSeconds > 0;

  const showControlsBriefly = useCallback(() => {
    setControlsVisible(true);
    if (hideTimer.current) window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => {
      if (videoRef.current && !videoRef.current.paused) {
        setControlsVisible(false);
      }
    }, 3000);
  }, []);

  useEffect(() => {
    appliedInitial.current = false;
    trialFired.current = false;
    setError(false);
    setCurrent(0);
    setPlaying(false);
  }, [src]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.playbackRate = RATES[rateIndex];
  }, [rateIndex]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = muted;
    v.volume = volume;
  }, [muted, volume]);

  useEffect(() => {
    const onFs = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  useEffect(() => {
    return () => {
      if (hideTimer.current) window.clearTimeout(hideTimer.current);
    };
  }, []);

  const togglePlay = useCallback(() => {
    const v = videoRef.current;
    if (!v || error) return;
    if (v.paused) {
      void v.play().catch(() => setError(true));
    } else {
      v.pause();
    }
  }, [error]);

  const onLoadedMetadata = () => {
    const v = videoRef.current;
    if (!v) return;
    setDuration(v.duration || 0);
    if (!appliedInitial.current && initialTime > 0) {
      const max = limited ? Math.min(initialTime, trialSeconds! - 0.5) : initialTime;
      if (max > 0 && max < (v.duration || Infinity)) {
        v.currentTime = max;
        setCurrent(max);
      }
      appliedInitial.current = true;
    }
    if (autoPlay) {
      void v.play().catch(() => undefined);
    }
  };

  const handleTimeUpdate = () => {
    const v = videoRef.current;
    if (!v) return;
    const t = v.currentTime || 0;
    setCurrent(t);
    onTimeUpdate?.(t, v.duration || 0);

    if (limited && t >= trialSeconds! && !trialFired.current) {
      trialFired.current = true;
      v.pause();
      v.currentTime = trialSeconds!;
      setCurrent(trialSeconds!);
      setPlaying(false);
      onTrialEnd?.();
    }
  };

  const handleSeek = (event: React.ChangeEvent<HTMLInputElement>) => {
    const v = videoRef.current;
    if (!v) return;
    let next = Number(event.target.value);
    if (limited && next > trialSeconds!) {
      next = trialSeconds!;
    }
    v.currentTime = next;
    setCurrent(next);
  };

  const handleSeeking = () => {
    const v = videoRef.current;
    if (!v || !limited) return;
    if (v.currentTime > trialSeconds!) {
      v.currentTime = trialSeconds!;
    }
  };

  const toggleFullscreen = async () => {
    const el = containerRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // ignore
    }
  };

  const maxSeek = limited ? Math.min(duration || trialSeconds!, trialSeconds!) : duration || 0;

  return (
    // 播放器容器：鼠标移动显示控件；键盘焦点落在内部 button/slider 上
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events -- chrome UI shell
    <div
      ref={containerRef}
      className={className}
      onMouseMove={showControlsBriefly}
      onClick={showControlsBriefly}
      style={{
        position: 'relative',
        width: '100%',
        aspectRatio: '16 / 9',
        maxHeight: '70vh',
        backgroundColor: '#0a0a0a',
        borderRadius: 12,
        overflow: 'hidden',
        ...style,
      }}
    >
      {/* 录播课程暂无字幕轨；控件区已提供进度与播放控制 */}
      {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
      <video
        ref={videoRef}
        src={src}
        poster={poster}
        playsInline
        preload="metadata"
        onLoadedMetadata={onLoadedMetadata}
        onTimeUpdate={handleTimeUpdate}
        onSeeking={handleSeeking}
        onPlay={() => {
          setPlaying(true);
          showControlsBriefly();
        }}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false);
          onEnded?.();
        }}
        onError={() => {
          setError(true);
          onError?.();
        }}
        onClick={(e) => {
          e.stopPropagation();
          togglePlay();
        }}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'contain',
          display: 'block',
          backgroundColor: '#000',
        }}
      />

      {error && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'rgba(0,0,0,0.75)',
            color: '#fff',
            fontSize: 14,
            padding: 24,
            textAlign: 'center',
          }}
        >
          视频加载失败，请检查网络后重试
        </div>
      )}

      {!playing && !error && (
        <button
          type="button"
          aria-label="播放"
          onClick={(e) => {
            e.stopPropagation();
            togglePlay();
          }}
          style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            transform: 'translate(-50%, -50%)',
            width: 64,
            height: 64,
            borderRadius: '50%',
            border: 'none',
            background: 'rgba(255,255,255,0.92)',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 8px 24px rgba(0,0,0,0.35)',
          }}
        >
          <Play size={28} fill="#111" color="#111" style={{ marginLeft: 3 }} />
        </button>
      )}

      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          padding: '28px 12px 10px',
          background: 'linear-gradient(transparent, rgba(0,0,0,0.75))',
          opacity: controlsVisible || !playing ? 1 : 0,
          transition: 'opacity 200ms ease',
          pointerEvents: controlsVisible || !playing ? 'auto' : 'none',
        }}
      >
        <input
          type="range"
          min={0}
          max={maxSeek || 0}
          step={0.1}
          value={Math.min(current, maxSeek || 0)}
          onChange={handleSeek}
          aria-label="进度"
          style={{ width: '100%', accentColor: '#3b82f6', cursor: 'pointer' }}
        />
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            marginTop: 6,
            color: '#fff',
          }}
        >
          <button
            type="button"
            aria-label={playing ? '暂停' : '播放'}
            onClick={(e) => {
              e.stopPropagation();
              togglePlay();
            }}
            style={iconBtn}
          >
            {playing ? <Pause size={20} /> : <Play size={20} />}
          </button>

          <button
            type="button"
            aria-label={muted ? '取消静音' : '静音'}
            onClick={(e) => {
              e.stopPropagation();
              setMuted((m) => !m);
            }}
            style={iconBtn}
          >
            {muted || volume === 0 ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={muted ? 0 : volume}
            onChange={(e) => {
              const v = Number(e.target.value);
              setVolume(v);
              setMuted(v === 0);
            }}
            aria-label="音量"
            style={{ width: 72, accentColor: '#fff' }}
          />

          <span
            style={{
              fontSize: 12,
              fontVariantNumeric: 'tabular-nums',
              opacity: 0.9,
              minWidth: 96,
            }}
          >
            {formatTime(current)} / {formatTime(duration)}
          </span>

          <div style={{ flex: 1 }} />

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setRateIndex((i) => (i + 1) % RATES.length);
            }}
            style={{ ...iconBtn, fontSize: 12, minWidth: 40 }}
          >
            {RATES[rateIndex]}x
          </button>

          <button
            type="button"
            aria-label={fullscreen ? '退出全屏' : '全屏'}
            onClick={(e) => {
              e.stopPropagation();
              void toggleFullscreen();
            }}
            style={iconBtn}
          >
            {fullscreen ? <Minimize size={18} /> : <Maximize size={18} />}
          </button>
        </div>
      </div>
    </div>
  );
}

const iconBtn: React.CSSProperties = {
  appearance: 'none',
  border: 'none',
  background: 'transparent',
  color: '#fff',
  cursor: 'pointer',
  padding: 6,
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  borderRadius: 6,
};
