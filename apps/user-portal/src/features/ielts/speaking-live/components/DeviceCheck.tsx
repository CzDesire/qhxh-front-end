import { useCallback, useEffect, useRef, useState } from 'react';
import { Button, Card, CheckboxInput, Heading, Stack, Text } from '@qhxh/ui';
import { appConfig } from '@qhxh/config';
import { startRecording, type StreamRecorder } from '../audio/recorder';

export interface DeviceCheckProps {
  onReady: () => void;
  onCancel?: () => void;
  /** Page can pass an authenticated probe; the default only checks reachability. */
  probeNetwork?: () => Promise<void>;
  disabled?: boolean;
}

type DeviceStage = 'idle' | 'checking' | 'recording' | 'review' | 'error';

const TEST_SECONDS = 3;

async function defaultProbeNetwork(): Promise<void> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error('网络已断开，请连接网络后重试。');
  }
  if (typeof fetch !== 'function') {
    throw new Error('当前浏览器无法进行网络检测。');
  }
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 5_000);
  try {
    // Any HTTP status (including 401) proves the API host is reachable.
    const base = appConfig.apiBaseUrl.replace(/\/+$/, '');
    await fetch(`${base}/api/v1/ielts/speaking/papers?pageNum=1&pageSize=1`, {
      method: 'GET',
      cache: 'no-store',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
  } catch (error) {
    if ((error as { name?: string } | null)?.name === 'AbortError') {
      throw new Error('网络探测超时，请检查网络后重试。');
    }
    throw new Error('无法连接服务器，请检查网络后重试。');
  } finally {
    window.clearTimeout(timer);
  }
}

function micErrorMessage(error: unknown): string {
  const name = (error as { name?: string } | null)?.name;
  if (name === 'NotAllowedError' || name === 'SecurityError') {
    return '无法使用麦克风。请在地址栏允许麦克风权限后重试。';
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return '未检测到麦克风，请连接麦克风后重试。';
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return '麦克风被其他程序占用，请关闭占用程序后重试。';
  }
  if (error instanceof Error && error.message) return error.message;
  return '麦克风检测失败，请重试。';
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

/**
 * Pre-flight checks: microphone permission, a 3-second test recording with
 * playback, and an API reachability probe. `onReady` is only reachable after
 * all three succeed and the candidate confirms they heard the playback.
 */
export function DeviceCheck({
  onReady,
  onCancel,
  probeNetwork = defaultProbeNetwork,
  disabled = false,
}: DeviceCheckProps) {
  const [stage, setStage] = useState<DeviceStage>('idle');
  const [error, setError] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(TEST_SECONDS);
  const [testUrl, setTestUrl] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [networkOk, setNetworkOk] = useState(false);

  const mountedRef = useRef(true);
  const busyRef = useRef(false);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<StreamRecorder | null>(null);
  const testUrlRef = useRef<string | null>(null);
  const countdownTimerRef = useRef<number | null>(null);

  const clearCountdown = useCallback(() => {
    if (countdownTimerRef.current != null) {
      window.clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
  }, []);

  const releaseStream = useCallback(() => {
    try {
      streamRef.current?.getTracks().forEach((track) => track.stop());
    } catch {
      // Already stopped.
    }
    streamRef.current = null;
  }, []);

  const revokeTestUrl = useCallback(() => {
    if (testUrlRef.current) {
      URL.revokeObjectURL(testUrlRef.current);
      testUrlRef.current = null;
    }
    setTestUrl(null);
  }, []);

  const reset = useCallback(() => {
    clearCountdown();
    releaseStream();
    recorderRef.current = null;
    revokeTestUrl();
    setError(null);
    setConfirmed(false);
    setNetworkOk(false);
    setCountdown(TEST_SECONDS);
  }, [clearCountdown, releaseStream, revokeTestUrl]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      clearCountdown();
      const recorder = recorderRef.current;
      recorderRef.current = null;
      if (recorder) void recorder.stop().catch(() => undefined);
      releaseStream();
      if (testUrlRef.current) URL.revokeObjectURL(testUrlRef.current);
    };
  }, [clearCountdown, releaseStream]);

  const runCheck = useCallback(async () => {
    if (busyRef.current || disabled) return;
    busyRef.current = true;
    reset();
    setStage('checking');

    let networkError = '';
    const networkPromise = probeNetwork()
      .then(() => true)
      .catch((caught: unknown) => {
        networkError = caught instanceof Error ? caught.message : '网络探测失败。';
        return false;
      });

    try {
      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices ||
        typeof navigator.mediaDevices.getUserMedia !== 'function'
      ) {
        throw new Error('当前浏览器不支持麦克风，请使用 Chrome 或 Edge。');
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1,
        },
      });
      if (!mountedRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;
      const recorder = startRecording(stream);
      recorderRef.current = recorder;
      setStage('recording');
      setCountdown(TEST_SECONDS);
      countdownTimerRef.current = window.setInterval(() => {
        setCountdown((value) => Math.max(0, value - 1));
      }, 1_000);
      await wait(TEST_SECONDS * 1_000);
      clearCountdown();
      if (!mountedRef.current) return;

      const recording = await recorder.stop();
      recorderRef.current = null;
      releaseStream();
      const online = await networkPromise;
      if (!mountedRef.current) return;
      if (!recording || recording.blob.size === 0) {
        throw new Error('没有录到声音，请检查麦克风后重试。');
      }
      if (!online) throw new Error(networkError || '无法连接服务器，请检查网络后重试。');

      revokeTestUrl();
      const url = URL.createObjectURL(recording.blob);
      testUrlRef.current = url;
      setTestUrl(url);
      setNetworkOk(true);
      setStage('review');
    } catch (caught) {
      releaseStream();
      clearCountdown();
      if (!mountedRef.current) return;
      setError(micErrorMessage(caught));
      setStage('error');
    } finally {
      busyRef.current = false;
    }
  }, [clearCountdown, disabled, probeNetwork, releaseStream, reset, revokeTestUrl]);

  const canContinue = stage === 'review' && confirmed && networkOk && testUrl != null;

  return (
    <Card padding={4}>
      <Stack gap={4}>
        <Stack gap={1}>
          <Heading level={2}>设备检查</Heading>
          <Text type="body" style={{ color: 'var(--color-text-secondary)' }}>
            考试需要麦克风和稳定网络。请戴好耳机，避免回声。检查通过后才能开始。
          </Text>
        </Stack>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
            gap: 8,
          }}
        >
          {[
            {
              label: '麦克风权限',
              done: stage === 'recording' || stage === 'review',
              active: stage === 'checking',
            },
            {
              label: '3 秒试录回放',
              done: stage === 'review',
              active: stage === 'recording',
            },
            {
              label: '网络连接',
              done: networkOk,
              active: stage === 'checking',
            },
          ].map((item) => (
            <div
              key={item.label}
              style={{
                padding: '10px 12px',
                borderRadius: 10,
                border: `1px solid ${
                  item.done ? 'var(--color-success, #1f9d55)' : 'var(--color-border)'
                }`,
                background: item.done
                  ? 'rgba(31,157,85,0.07)'
                  : item.active
                    ? 'var(--color-background-body)'
                    : 'transparent',
              }}
            >
              <Text type="supporting">
                {item.done ? '✓ ' : item.active ? '… ' : ''}
                {item.label}
              </Text>
            </div>
          ))}
        </div>

        {stage === 'recording' ? (
          <Stack direction="horizontal" gap={2} vAlign="center" role="status">
            <Text type="body" weight="medium">
              正在试录：{countdown}s
            </Text>
            <Text type="supporting">请说一两句话，例如 “Hello, my name is …”。</Text>
          </Stack>
        ) : null}

        {stage === 'review' && testUrl ? (
          <Stack gap={2}>
            <Text type="supporting">试录完成。请播放并确认能听到自己的声音。</Text>
            {/* Candidate's own test recording; there is no caption source. */}
            {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
            <audio controls src={testUrl} style={{ width: '100%' }} />
            <CheckboxInput
              label="我能听到刚才的回放，麦克风和扬声器正常"
              value={confirmed}
              onChange={setConfirmed}
            />
          </Stack>
        ) : null}

        {stage === 'error' && error ? (
          <Text type="body" role="alert" style={{ color: 'var(--color-error)' }}>
            {error}
          </Text>
        ) : null}

        <Stack direction="horizontal" gap={3} wrap="wrap" vAlign="center">
          <Button
            label={
              stage === 'review'
                ? '重新检测'
                : stage === 'recording' || stage === 'checking'
                  ? '检测中…'
                  : stage === 'error'
                    ? '重试设备检查'
                    : '开始设备检查'
            }
            variant="secondary"
            isLoading={stage === 'checking' || stage === 'recording'}
            isDisabled={disabled || stage === 'checking' || stage === 'recording'}
            onClick={() => void runCheck()}
          />
          <Button
            label="检查通过，继续"
            variant="primary"
            isDisabled={!canContinue || disabled}
            onClick={onReady}
          />
          {onCancel ? <Button label="返回" variant="ghost" onClick={onCancel} /> : null}
        </Stack>
      </Stack>
    </Card>
  );
}
