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
