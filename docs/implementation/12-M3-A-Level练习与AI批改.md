# 12 - M3: A-Level 练习与 AI 批改

## 目标

实现用户端 A-Level 练习模块：题目列表、练习页、拍照/图片上传、统一 AI 批改服务接入、报告展示，完成 M4「AI 批改可用」里程碑。

## 前置依赖

- 已完成 `07-M1-三端登录与基础骨架.md`。
- 已完成 `09-M2-用户端首页与数据展示.md`。
- 已完成 `10-M3-雅思练习模块.md`（QuestionCard、AnswerSheet 可复用）。
- `@qhxh/ai` 共享包已规划，本任务中实现。
- 后端已提供 A-Level 题目、上传、AI 批改、报告接口（或先用 MSW mock）。
- 已阅读 PRD-Module-03-Alevel模块.md。

## 输出产物清单

```text
packages/ai/
├── package.json
├── tsconfig.json
└── src/
    ├── index.ts
    ├── client.ts
    ├── schemas.ts
    ├── hooks/
    │   └── useAIChatStream.ts
    └── types.ts

apps/user-portal/src/
├── pages/
│   └── alevel/
│       ├── AlevelPage.tsx
│       ├── PaperListPage.tsx
│       ├── PracticePage.tsx
│       └── ReportPage.tsx
├── features/
│   └── alevel/
│       ├── components/
│       │   ├── ImageUploader.tsx
│       │   └── AIReportCard.tsx
│       ├── hooks/
│       │   ├── useAlevelPapers.ts
│       │   ├── useAlevelPractice.ts
│       │   └── useAIGrading.ts
│       └── stores/
│           └── alevelStore.ts
└── lib/
    └── api.ts
```

## 关键约束

- AI 统一入口：`POST /api/v1/ai/chat`，SSE 流式。
- 60 秒超时（`AbortController`）。
- AI 返回必须经 Zod 严格 JSON 校验；失败进入 `manual_review` 状态。
- 必须记录 `request_id`。
- A-Level 支持客观题和主观题；主观题通过拍照上传，AI 批改返回分数与解析。

## 实现步骤

### 1. `@qhxh/ai` 包

`packages/ai/package.json`：

```json
{
  "name": "@qhxh/ai",
  "version": "0.0.1",
  "private": true,
  "type": "module",
  "main": "./src/index.ts",
  "types": "./src/index.ts",
  "scripts": {
    "typecheck": "tsc --noEmit",
    "lint": "eslint .",
    "lint:fix": "eslint . --fix"
  },
  "dependencies": {
    "@qhxh/config": "workspace:*",
    "@qhxh/utils": "workspace:*",
    "zod": "^3.23.0"
  },
  "devDependencies": {
    "@types/react": "^18.3.0",
    "react": "^18.3.1",
    "typescript": "^5.4.5"
  },
  "peerDependencies": {
    "react": "^18.3.1"
  }
}
```

`packages/ai/src/schemas.ts`：

```ts
import { z } from 'zod';

export const gradingResultSchema = z.object({
  score: z.number().min(0).max(100),
  maxScore: z.number().default(100),
  feedback: z.string(),
  corrections: z
    .array(
      z.object({
        questionId: z.number(),
        score: z.number(),
        comment: z.string(),
      }),
    )
    .default([]),
  requestId: z.string(),
});

export type GradingResult = z.infer<typeof gradingResultSchema>;

export const chatMessageSchema = z.object({
  role: z.enum(['system', 'user', 'assistant']),
  content: z.string(),
});

export const chatResponseSchema = z.object({
  id: z.string(),
  choices: z.array(
    z.object({
      message: chatMessageSchema,
      finish_reason: z.string().optional(),
    }),
  ),
});
```

`packages/ai/src/client.ts`：

```ts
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
        feedback: 'AI 批改超时，已进入人工复核。',
        corrections: [],
        requestId: generateRequestId(),
      };
    }
    return {
      score: 0,
      maxScore: 100,
      feedback: `AI 返回格式异常，已进入人工复核。原始响应：${rawText.slice(0, 200)}`,
      corrections: [],
      requestId: generateRequestId(),
    };
  } finally {
    clearTimeout(timeout);
  }
}
```

`packages/ai/src/hooks/useAIChatStream.ts`：

```ts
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
```

### 2. 图片上传组件

`apps/user-portal/src/features/alevel/components/ImageUploader.tsx`：

```tsx
import { useState, useRef } from 'react';
import { Button } from '@qhxh/ui';
import { Upload, X } from 'lucide-react';

interface ImageUploaderProps {
  value?: string;
  onChange: (url?: string) => void;
}

export function ImageUploader({ value, onChange }: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const handleFile = async (file: File) => {
    setUploading(true);
    const form = new FormData();
    form.append('file', file);
    const res = await fetch('/api/common/upload', { method: 'POST', body: form });
    const data = await res.json();
    onChange(data.data.url);
    setUploading(false);
  };

  return (
    <div className="space-y-2">
      {value ? (
        <div className="relative inline-block">
          <img
            src={value}
            alt="uploaded"
            className="border-gray-alpha-400 max-h-48 rounded-md border"
          />
          <button
            onClick={() => onChange(undefined)}
            className="bg-destructive absolute -right-2 -top-2 rounded-full p-1 text-white"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      ) : (
        <Button
          variant="secondary"
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
        >
          <Upload className="mr-2 h-4 w-4" />
          {uploading ? '上传中...' : '拍照/上传'}
        </Button>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
      />
    </div>
  );
}
```

### 3. AI 批改 Hook

`apps/user-portal/src/features/alevel/hooks/useAIGrading.ts`：

```ts
import { useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { gradeWithAI, type AIChatPayload } from '@qhxh/ai';

export function useAIGrading() {
  const navigate = useNavigate();
  return useMutation({
    mutationFn: async (payload: AIChatPayload) => {
      const result = await gradeWithAI(payload);
      const res = await fetch('/api/alevel/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ result, rawPayload: payload }),
      });
      const data = await res.json();
      return data.data.recordId as number;
    },
    onSuccess: (recordId) => navigate(`/alevel/report/${recordId}`),
  });
}
```

### 4. 练习与报告页

A-Level 练习页复用 `QuestionCard` 和 `AnswerSheet`。
对于主观题，显示 `ImageUploader` 让用户上传答案图片。
提交时构建 prompt，包含题目内容和图片 URL，调用 `gradeWithAI`。

`AIReportCard` 展示：

- 总得分
- 每题批改结果（score + comment）
- AI 总体反馈
- 人工复核提示（当 status 为 manual_review 时）

## 验收标准

1. 用户端可查看 A-Level 题目列表并进入练习。
2. 主观题支持拍照/上传图片作为答案。
3. 提交后调用 AI 批改，60 秒内返回 JSON 结果。
4. AI 返回的 score/feedback/corrections 经 Zod 校验后展示。
5. AI 超时或 JSON 异常时进入 `manual_review` 状态，页面提示人工复核。
6. 报告页展示总分、分项点评、请求 ID。
7. `pnpm build` 在 user-portal 成功。

## 关联文档

- `00-全局约定与前置说明.md`
- `04-M1-共享UI组件库-qhxh-ui.md`
- `07-M1-三端登录与基础骨架.md`
- `09-M2-用户端首页与数据展示.md`
- `10-M3-雅思练习模块.md`
- `../../qhxh-document/PRD-Module-03-Alevel模块.md`
