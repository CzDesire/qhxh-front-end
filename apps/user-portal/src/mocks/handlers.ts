import { http, HttpResponse } from 'msw';
import {
  MOCK_AI_REVIEW,
  MOCK_AI_SESSIONS,
  MOCK_AI_TOPICS,
  MOCK_JIJING,
  MOCK_LEARNING_REPORT,
  MOCK_PRACTICE_STATS,
  MOCK_SETS,
  MOCK_WRONG_QUESTIONS,
  MOCK_WRONG_STATS,
  buildReport,
  filterSets,
  getAISessionDetail,
  getJijingDetail,
  getListeningPart,
  getReadingPassage,
  getSetDetail,
  getSpeakingPart,
  getWrongQuestionDetail,
  getWritingTask,
} from './ielts-data';
import {
  MOCK_ALEVEL_KNOWLEDGE,
  MOCK_ALEVEL_RECENT,
  MOCK_ALEVEL_REPORTS,
  MOCK_ALEVEL_SUBJECTS,
  MOCK_PHOTO_HISTORY,
  MOCK_PHOTO_RESULTS,
  buildAlevelReportFromSubmit,
  createPhotoCorrection,
  filterAlevelPapers,
  getAlevelPaper,
  getAlevelReport,
} from './alevel-data';
import type { AlevelSubject } from '@qhxh/types';

function ok<T>(data: T) {
  return HttpResponse.json({ code: 200, msg: 'success', data });
}

function notFound(message = '资源不存在') {
  return HttpResponse.json({ code: 404, msg: message, data: null }, { status: 404 });
}

let nextRecordId = 2000;
const drafts = new Map<string, unknown>();
const favorites = new Set(MOCK_JIJING.filter((j) => j.isFavorite).map((j) => j.jijingId));
const wrongMastery = new Map(MOCK_WRONG_QUESTIONS.map((w) => [w.wqId, w.status]));
const aiSessions = [...MOCK_AI_SESSIONS];
const sessionMessages = new Map(
  aiSessions.map((s) => {
    const detail = getAISessionDetail(s.sessionId);
    return [s.sessionId, detail?.messages ?? []] as const;
  }),
);

// Mutable demo profile for settings page (session-scoped mock state)
let mockProfile = {
  userId: 1,
  userName: 'demo',
  nickName: '演示用户',
  email: 'demo@qhxh.com',
  phonenumber: '13800000000',
  avatar: '',
  roles: ['user', 'teacher', 'admin'] as string[],
  permissions: ['*:*:*'] as string[],
};
let mockPassword = 'demo';

export const handlers = [
  http.post('/api/login', async ({ request }) => {
    const body = (await request.json()) as { username?: string; password?: string };
    if (body.username === 'demo' && body.password === 'demo') {
      return HttpResponse.json({
        code: 200,
        msg: 'success',
        data: { accessToken: 'demo-token', expiresIn: 9999999999 },
      });
    }
    return HttpResponse.json({ code: 500, msg: '用户名或密码错误' }, { status: 401 });
  }),

  http.get('/api/getInfo', () => {
    return HttpResponse.json({
      code: 200,
      msg: 'success',
      data: { ...mockProfile },
    });
  }),

  http.put('/api/users/me', async ({ request }) => {
    const body = (await request.json()) as Partial<typeof mockProfile>;
    mockProfile = {
      ...mockProfile,
      nickName: body.nickName ?? mockProfile.nickName,
      email: body.email ?? mockProfile.email,
      phonenumber: body.phonenumber ?? mockProfile.phonenumber,
      avatar: body.avatar ?? mockProfile.avatar,
    };
    return HttpResponse.json({
      code: 200,
      msg: 'success',
      data: { ...mockProfile },
    });
  }),

  http.put('/api/users/me/password', async ({ request }) => {
    const body = (await request.json()) as { oldPassword?: string; newPassword?: string };
    if (!body.oldPassword || body.oldPassword !== mockPassword) {
      return HttpResponse.json(
        { code: 500, msg: '当前密码不正确', data: null },
        { status: 200 },
      );
    }
    if (!body.newPassword || body.newPassword.length < 8) {
      return HttpResponse.json(
        { code: 500, msg: '新密码至少 8 位', data: null },
        { status: 200 },
      );
    }
    if (body.newPassword === body.oldPassword) {
      return HttpResponse.json(
        { code: 500, msg: '新密码不能与当前密码相同', data: null },
        { status: 200 },
      );
    }
    mockPassword = body.newPassword;
    return HttpResponse.json({ code: 200, msg: 'success', data: null });
  }),

  http.get('/api/getRouters', () => {
    return HttpResponse.json({ code: 200, msg: 'success', data: [] });
  }),

  http.get('/api/carousel/list', () => {
    return HttpResponse.json({
      code: 200,
      msg: 'success',
      rows: [
        {
          id: 1,
          title: '轮播 1',
          imageUrl: 'https://via.placeholder.com/800x300',
          linkUrl: '/',
          sortOrder: 1,
          isEnabled: true,
        },
      ],
      total: 1,
    });
  }),

  // —— 雅思：真题 ——
  http.get('/api/question-banks', ({ request }) => {
    const url = new URL(request.url);
    return ok(
      filterSets({
        year: url.searchParams.get('year'),
        month: url.searchParams.get('month'),
        subject: url.searchParams.get('subject'),
        keyword: url.searchParams.get('keyword'),
        page: Number(url.searchParams.get('page') || 1),
        pageSize: Number(url.searchParams.get('pageSize') || 12),
      }),
    );
  }),

  http.get('/api/question-banks/filters', () => {
    const years = Array.from(new Set(MOCK_SETS.map((s) => Number(s.date.slice(0, 4))))).sort(
      (a, b) => b - a,
    );
    return ok({ years, months: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] });
  }),

  http.get('/api/question-banks/:setId', ({ params }) => {
    const detail = getSetDetail(String(params.setId));
    if (!detail) return notFound('套题不存在');
    return ok(detail);
  }),

  http.get('/api/question-banks/:setId/listening', ({ params, request }) => {
    const url = new URL(request.url);
    const part = Number(url.searchParams.get('part') || 1);
    return ok(getListeningPart(String(params.setId), part));
  }),

  http.get('/api/question-banks/:setId/reading', ({ params, request }) => {
    const url = new URL(request.url);
    const passage = Number(url.searchParams.get('passage') || 1);
    return ok(getReadingPassage(String(params.setId), passage));
  }),

  http.get('/api/question-banks/:setId/writing', ({ params, request }) => {
    const url = new URL(request.url);
    const task = Number(url.searchParams.get('task') || 1) as 1 | 2;
    return ok(getWritingTask(String(params.setId), task));
  }),

  http.get('/api/question-banks/:setId/speaking', ({ params, request }) => {
    const url = new URL(request.url);
    const part = Number(url.searchParams.get('part') || 1);
    return ok(getSpeakingPart(String(params.setId), part));
  }),

  http.get('/api/practice/stats', () => ok(MOCK_PRACTICE_STATS)),

  http.get('/api/practice/status', ({ request }) => {
    const url = new URL(request.url);
    const setId = url.searchParams.get('setId') || '';
    const detail = getSetDetail(setId);
    if (!detail) return notFound();
    return ok({
      setId,
      subjects: detail.subjects,
    });
  }),

  http.get('/api/practice/history', ({ request }) => {
    const url = new URL(request.url);
    const setId = url.searchParams.get('setId') || '';
    const detail = getSetDetail(setId);
    return ok(detail?.history ?? []);
  }),

  http.get('/api/practice/draft', ({ request }) => {
    const url = new URL(request.url);
    const setId = url.searchParams.get('setId');
    const subject = url.searchParams.get('subject');
    const key = `${setId}:${subject}`;
    return ok(drafts.get(key) ?? null);
  }),

  http.post('/api/practice/draft', async ({ request }) => {
    const body = (await request.json()) as {
      setId: string;
      subject: string;
      part?: number;
      answers?: unknown;
      content?: string;
    };
    const key = `${body.setId}:${body.subject}`;
    drafts.set(key, body);
    return ok({ draftId: key, savedAt: new Date().toISOString() });
  }),

  http.post('/api/practice/submit', async ({ request }) => {
    const body = (await request.json()) as {
      setId: string;
      subject: string;
      part?: number;
      answers?: Record<string, unknown>;
      durationSeconds?: number;
      content?: string;
    };
    const recordId = nextRecordId++;
    const isSubjective = body.subject === 'writing' || body.subject === 'speaking';
    const answers = body.answers ?? {};
    const totalCount = Object.keys(answers).length || 10;
    const correctCount = Math.max(1, Math.floor(totalCount * 0.75));
    return ok({
      recordId,
      score: isSubjective ? 6.5 : Number(((correctCount / totalCount) * 9).toFixed(1)),
      bandScore: isSubjective ? 6.5 : Number(((correctCount / totalCount) * 9).toFixed(1)),
      correctCount: isSubjective ? undefined : correctCount,
      totalCount: isSubjective ? undefined : totalCount,
      status: isSubjective ? 'ai_scoring' : 'scored',
      message: isSubjective ? '已提交，AI 评分中' : '提交成功',
    });
  }),

  http.get('/api/practice/report/:recordId', ({ params }) => {
    const recordId = Number(params.recordId);
    return ok(buildReport(recordId));
  }),

  http.get('/api/practice/trend', () => ok(MOCK_LEARNING_REPORT.subjectTrend)),

  http.get('/api/learning-report', ({ request }) => {
    const url = new URL(request.url);
    const period = url.searchParams.get('period') || '30d';
    return ok({ ...MOCK_LEARNING_REPORT, period });
  }),

  // —— 机经 ——
  http.get('/api/jijing', ({ request }) => {
    const url = new URL(request.url);
    const subject = url.searchParams.get('subject');
    const year = url.searchParams.get('year');
    const page = Number(url.searchParams.get('page') || 1);
    const pageSize = Number(url.searchParams.get('pageSize') || 12);
    let rows = MOCK_JIJING.map((j) => ({ ...j, isFavorite: favorites.has(j.jijingId) }));
    if (subject && subject !== 'all') rows = rows.filter((j) => j.subject === subject);
    if (year) rows = rows.filter((j) => String(j.year) === year);
    const total = rows.length;
    const start = (page - 1) * pageSize;
    return ok({ rows: rows.slice(start, start + pageSize), total, pageNum: page, pageSize });
  }),

  http.get('/api/jijing/:jijingId', ({ params }) => {
    const detail = getJijingDetail(String(params.jijingId));
    if (!detail) return notFound('机经不存在');
    return ok({ ...detail, isFavorite: favorites.has(detail.jijingId) });
  }),

  http.post('/api/jijing/:jijingId/favorite', ({ params }) => {
    const id = String(params.jijingId);
    if (favorites.has(id)) favorites.delete(id);
    else favorites.add(id);
    return ok({ isFavorite: favorites.has(id) });
  }),

  // —— 错题集 ——
  http.get('/api/wrong-questions/stats', () => ok(MOCK_WRONG_STATS)),

  http.get('/api/wrong-questions', ({ request }) => {
    const url = new URL(request.url);
    const subject = url.searchParams.get('subject');
    const status = url.searchParams.get('status');
    const sort = url.searchParams.get('sort') || 'last_wrong';
    let rows = MOCK_WRONG_QUESTIONS.map((w) => ({
      ...w,
      status: wrongMastery.get(w.wqId) ?? w.status,
    }));
    if (subject && subject !== 'all') rows = rows.filter((w) => w.subject === subject);
    if (status && status !== 'all') rows = rows.filter((w) => w.status === status);
    if (sort === 'wrong_count') rows = rows.sort((a, b) => b.wrongCount - a.wrongCount);
    else rows = rows.sort((a, b) => b.lastWrongAt.localeCompare(a.lastWrongAt));
    return ok({ rows, total: rows.length, pageNum: 1, pageSize: 50 });
  }),

  http.get('/api/wrong-questions/:wqId', ({ params }) => {
    const detail = getWrongQuestionDetail(String(params.wqId));
    if (!detail) return notFound('错题不存在');
    return ok({
      ...detail,
      status: wrongMastery.get(detail.wqId) ?? detail.status,
    });
  }),

  http.post('/api/wrong-questions/:wqId/master', async ({ params, request }) => {
    const body = (await request.json()) as { mastered?: boolean };
    wrongMastery.set(String(params.wqId), body.mastered === false ? 'unmastered' : 'mastered');
    return ok({ status: wrongMastery.get(String(params.wqId)) });
  }),

  http.post('/api/wrong-questions/:wqId/retry', async ({ params, request }) => {
    const body = (await request.json()) as { answer?: unknown };
    const detail = getWrongQuestionDetail(String(params.wqId));
    const correct =
      String(body.answer ?? '')
        .trim()
        .toLowerCase() ===
      String(detail?.correctAnswer ?? '')
        .trim()
        .toLowerCase();
    if (correct) wrongMastery.set(String(params.wqId), 'mastered');
    return ok({ correct, explanation: detail?.explanation });
  }),

  // —— AI ——
  http.get('/api/ai/topics', () => ok(MOCK_AI_TOPICS)),

  http.get('/api/ai/sessions', () => ok({ rows: aiSessions, total: aiSessions.length })),

  http.get('/api/ai/sessions/:sessionId', ({ params }) => {
    const detail = getAISessionDetail(String(params.sessionId));
    if (!detail) return notFound('会话不存在');
    const messages = sessionMessages.get(detail.sessionId) ?? detail.messages;
    return ok({ ...detail, messages });
  }),

  http.post('/api/ai/chat', async ({ request }) => {
    const body = (await request.json()) as {
      sessionId?: string;
      topicId?: string;
      message: string;
    };
    const topic = MOCK_AI_TOPICS.find((t) => t.id === body.topicId) ?? MOCK_AI_TOPICS[0];
    let sessionId = body.sessionId;
    if (!sessionId) {
      sessionId = `sess-${Date.now()}`;
      aiSessions.unshift({
        sessionId,
        topicId: topic.id,
        topicTitle: topic.title,
        subject: topic.subject,
        updatedAt: new Date().toISOString(),
        messageCount: 0,
        preview: body.message.slice(0, 40),
      });
      sessionMessages.set(sessionId, []);
    }
    const messages = sessionMessages.get(sessionId) ?? [];
    const userMsg = {
      id: `u-${Date.now()}`,
      role: 'user' as const,
      content: body.message,
      createdAt: new Date().toISOString(),
    };
    const assistantMsg = {
      id: `a-${Date.now()}`,
      role: 'assistant' as const,
      content: `收到。针对「${topic.title}」，建议你：1）先定位关键词；2）排除干扰项；3）用自己的话复述逻辑。你刚才的回答是：「${body.message.slice(0, 80)}」。请再尝试改写一版更精确的答案。`,
      createdAt: new Date().toISOString(),
    };
    messages.push(userMsg, assistantMsg);
    sessionMessages.set(sessionId, messages);
    const session = aiSessions.find((s) => s.sessionId === sessionId);
    if (session) {
      session.messageCount = messages.length;
      session.updatedAt = new Date().toISOString();
      session.preview = body.message.slice(0, 40);
    }
    return ok({ sessionId, message: assistantMsg });
  }),

  http.get('/api/ai/review-recommendations', () => ok(MOCK_AI_REVIEW)),

  http.post('/api/ai/review-recommendations/refresh', () =>
    ok(
      MOCK_AI_REVIEW.map((r, i) => ({
        ...r,
        id: `${r.id}-r${i}`,
        reason: `${r.reason}（已刷新）`,
      })),
    ),
  ),

  http.get('/api/ai/review-history', () =>
    ok({
      rows: MOCK_AI_REVIEW.map((r) => ({
        ...r,
        completedAt: '2024-06-01T10:00:00Z',
        score: 6.5,
      })),
      total: MOCK_AI_REVIEW.length,
    }),
  ),

  // —— 音频进度 ——
  http.get('/api/audio/progress', () => ok({ position: 0 })),
  http.post('/api/audio/progress', async () => ok({ success: true })),

  // —— 兼容旧 ielts papers 接口 ——
  http.get('/api/ielts/papers', ({ request }) => {
    const url = new URL(request.url);
    const module = url.searchParams.get('module') || 'listening';
    const rows = MOCK_SETS.map((s, idx) => ({
      id: idx + 1,
      title: `${s.date} ${module}`,
      module,
      questions: getListeningPart(s.setId, 1).questions,
      durationSeconds: 1800,
      totalScore: 40,
      setId: s.setId,
    }));
    return HttpResponse.json({ code: 200, msg: 'success', data: { rows, total: rows.length } });
  }),

  http.get('/api/ielts/papers/:paperId', ({ params }) => {
    const paperId = Number(params.paperId) || 1;
    const set = MOCK_SETS[(paperId - 1) % MOCK_SETS.length];
    const listening = getListeningPart(set.setId, 1);
    return ok({
      id: paperId,
      title: `${set.date} Listening`,
      module: 'listening',
      questions: listening.questions,
      durationSeconds: 1800,
      totalScore: 40,
      setId: set.setId,
    });
  }),

  http.post('/api/ielts/submit', async () => {
    const recordId = nextRecordId++;
    return ok({ recordId, score: 28, totalScore: 40 });
  }),

  http.get('/api/ielts/report/:recordId', ({ params }) => {
    const report = buildReport(Number(params.recordId));
    return ok({
      recordId: report.recordId,
      paperId: 1,
      title: report.title,
      score: report.totalScore,
      totalScore: 9,
      correctCount: 30,
      totalCount: 40,
      durationSeconds: report.durationSeconds,
      details: report.details ?? [],
    });
  }),

  // —— A-Level 模块 ——
  http.get('/api/alevel/subjects', () => ok(MOCK_ALEVEL_SUBJECTS)),

  http.get('/api/alevel/subjects/:id', ({ params }) => {
    const subject = MOCK_ALEVEL_SUBJECTS.find((s) => s.id === params.id);
    if (!subject) return notFound('科目不存在');
    return ok(subject);
  }),

  http.get('/api/alevel/recent-activity', () => ok(MOCK_ALEVEL_RECENT)),

  http.get('/api/alevel/papers', ({ request }) => {
    const url = new URL(request.url);
    const rows = filterAlevelPapers({
      subject: url.searchParams.get('subject'),
      year: url.searchParams.get('year'),
      season: url.searchParams.get('season'),
      keyword: url.searchParams.get('keyword'),
      freeOnly: url.searchParams.get('freeOnly') === 'true',
    });
    const page = Number(url.searchParams.get('page') || 1);
    const pageSize = Number(url.searchParams.get('pageSize') || 20);
    const start = (page - 1) * pageSize;
    return ok({
      rows: rows.slice(start, start + pageSize),
      total: rows.length,
      page,
      pageSize,
    });
  }),

  http.get('/api/alevel/papers/:paperId', ({ params }) => {
    const paper = getAlevelPaper(Number(params.paperId));
    if (!paper) return notFound('套题不存在');
    return ok(paper);
  }),

  http.post('/api/alevel/submit', async ({ request }) => {
    const body = (await request.json()) as {
      paperId?: number;
      result?: {
        score: number;
        maxScore: number;
        feedback: string;
        requestId: string;
        corrections: { questionId: number; score: number; comment: string }[];
      };
    };
    const report = buildAlevelReportFromSubmit(body);
    MOCK_ALEVEL_REPORTS.unshift(report);
    return ok({ recordId: report.recordId, score: report.score, totalScore: report.totalScore });
  }),

  http.get('/api/alevel/report/:recordId', ({ params }) => {
    const report = getAlevelReport(Number(params.recordId));
    if (!report) return notFound('报告不存在');
    return ok(report);
  }),

  http.get('/api/alevel/reports', () => ok({ rows: MOCK_ALEVEL_REPORTS, total: MOCK_ALEVEL_REPORTS.length })),

  http.get('/api/alevel/knowledge-points', ({ request }) => {
    const url = new URL(request.url);
    const subject = (url.searchParams.get('subject') || 'math') as AlevelSubject;
    return ok(MOCK_ALEVEL_KNOWLEDGE[subject] ?? []);
  }),

  http.get('/api/alevel/photo-history', () => ok(MOCK_PHOTO_HISTORY)),

  http.post('/api/alevel/ai-correction', async ({ request }) => {
    const body = (await request.json()) as { oss_url?: string; imageUrl?: string; subject?: AlevelSubject };
    const result = createPhotoCorrection({
      imageUrl: body.oss_url || body.imageUrl || '/course-alevel.svg',
      subject: body.subject,
    });
    return ok({ id: result.id, status: result.status });
  }),

  http.get('/api/alevel/ai-correction/:id', ({ params }) => {
    const result = MOCK_PHOTO_RESULTS[String(params.id)];
    if (!result) return notFound('批改记录不存在');
    return ok(result);
  }),

  http.get('/api/alevel/ai-correction/:id/result', ({ params }) => {
    const result = MOCK_PHOTO_RESULTS[String(params.id)];
    if (!result) return notFound('批改记录不存在');
    return ok(result);
  }),

  http.post('/api/alevel/ai-correction/:id/feedback', async () => ok({ success: true })),

  http.post('/api/common/upload', async () =>
    ok({ url: `/course-alevel.svg?t=${Date.now()}`, path: 'alevel/photos/demo.jpg' }),
  ),

  // AI 流式批改（gradeWithAI 使用 SSE）
  http.post('/api/v1/ai', async () => {
    const payload = {
      score: 72,
      maxScore: 100,
      feedback:
        '整体答题完整。客观题正确率较高；主观题步骤基本清晰，建议在证明与单位规范上再加强。',
      corrections: [
        { questionId: 1, score: 5, comment: '计算正确。' },
        { questionId: 2, score: 4, comment: '答案正确。' },
        { questionId: 3, score: 10, comment: '证明思路正确，个别步骤可补充说明。' },
      ],
      requestId: `req-ai-${Date.now()}`,
    };
    const body = `data: ${JSON.stringify(payload)}\n\n`;
    return new HttpResponse(body, {
      status: 200,
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
      },
    });
  }),
];
