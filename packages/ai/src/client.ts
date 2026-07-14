import { appConfig } from '@qhxh/config';
import { generateRequestId } from '@qhxh/utils';
import { gradingResultSchema, type GradingResult } from './schemas';

export type AIStatus = 'idle' | 'streaming' | 'timeout' | 'error' | 'manual_review';

export interface AIChatPayload {
  messages: { role: 'system' | 'user' | 'assistant'; content: string }[];
  task: 'grading' | 'chat' | 'explanation';
  attachments?: { type: string; url: string }[];
}

export async function* chatStream(payload: AIChatPayload, signal: AbortSignal) {
  const requestId = generateRequestId();
  const res = await fetch(appConfig.aiBaseUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Request-ID': requestId },
    body: JSON.stringify({ ...payload, requestId }),
    signal,
    credentials: 'include',
  });

  if (!res.ok) throw new Error(`AI request failed: ${res.status}`);
  if (!res.body) throw new Error('Empty response body');

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';
    for (const line of lines) {
      if (line.startsWith('data:')) {
        yield line.slice(5).trim();
      }
    }
  }
}

export async function gradeWithAI(payload: AIChatPayload): Promise<GradingResult> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), appConfig.aiTimeoutMs);
  let rawText = '';

  try {
    for await (const chunk of chatStream({ ...payload, task: 'grading' }, controller.signal)) {
      rawText += chunk;
    }

    const parsed = JSON.parse(rawText);
    const result = gradingResultSchema.parse(parsed);
    return result;
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      return {
        score: 0,
        maxScore: 100,
        feedback: 'AI grading timeout. Manual review required.',
        corrections: [],
        requestId: generateRequestId(),
      };
    }
    return {
      score: 0,
      maxScore: 100,
      feedback: `AI returned invalid format. Manual review required. Raw: ${rawText.slice(0, 200)}`,
      corrections: [],
      requestId: generateRequestId(),
    };
  } finally {
    clearTimeout(timeout);
  }
}
