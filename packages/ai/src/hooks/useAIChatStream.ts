import { useState, useCallback } from 'react';
import { chatStream, type AIChatPayload, type AIStatus } from '../client';

export function useAIChatStream() {
  const [messages, setMessages] = useState<{ role: string; content: string }[]>([]);
  const [status, setStatus] = useState<AIStatus>('idle');

  const send = useCallback(async (payload: AIChatPayload) => {
    setStatus('streaming');
    const controller = new AbortController();
    let content = '';

    try {
      for await (const chunk of chatStream(payload, controller.signal)) {
        content += chunk;
        setMessages((prev) => [...prev, { role: 'assistant', content }]);
      }
      setStatus('idle');
    } catch (error) {
      setStatus(error instanceof Error && error.name === 'AbortError' ? 'timeout' : 'error');
    }
  }, []);

  return { messages, status, send };
}
