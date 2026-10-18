import type {
  AIReviewRecommendation,
  AISessionDetail,
  AISessionSummary,
  AITopic,
  IeltsPracticeReport,
  IeltsSetDetail,
  IeltsSetListItem,
  JijingDetail,
  JijingFolderTreeNode,
  JijingListItem,
  JijingNode,
  JijingPreview,
  LearningReportOverview,
  ListeningPartContent,
  PracticeStats,
  ReadingPassageContent,
  SpeakingPartContent,
  WrongQuestionDetail,
  WrongQuestionStats,
  WrongQuestionSummary,
  WritingTaskContent,
} from '@qhxh/types';
import type { QuestionDto } from '@qhxh/types';

const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

function subjectDefaults(overrides?: Partial<IeltsSetListItem['subjects'][0]>) {
  return [
    {
      subject: 'listening' as const,
      questionCount: 40,
      durationMinutes: 40,
      status: 'not_started' as const,
      ...overrides,
    },
    {
      subject: 'reading' as const,
      questionCount: 40,
      durationMinutes: 60,
      status: 'not_started' as const,
    },
    {
      subject: 'writing' as const,
      questionCount: 2,
      durationMinutes: 60,
      status: 'not_started' as const,
    },
    {
      subject: 'speaking' as const,
      questionCount: 3,
      durationMinutes: 14,
      status: 'not_started' as const,
    },
  ];
}

/** 生成一套基础 mock 套题（保留 2024-01 / 2024-02 的练习进度特判） */
function makeSet(
  date: string,
  opts: {
    weekday?: string;
    examType?: string;
    region?: string;
    difficulty?: 1 | 2 | 3 | 4 | 5;
    isFree?: boolean;
    overallStatus?: IeltsSetListItem['overallStatus'];
    subjects?: IeltsSetListItem['subjects'];
    userScore?: number;
    recordId?: number;
  } = {},
): IeltsSetListItem {
  return {
    setId: date,
    date,
    weekday: opts.weekday ?? '周六',
    examType: opts.examType ?? 'A类',
    region: opts.region ?? '中国大陆',
    difficulty: opts.difficulty ?? 3,
    subjects: opts.subjects ?? subjectDefaults(),
    overallStatus: opts.overallStatus ?? 'not_started',
    userScore: opts.userScore,
    recordId: opts.recordId,
    isFree: opts.isFree ?? false,
  };
}

/** 按年月批量铺开，贴近 ieltsonlinetests 的「年合集 + 月卷」展示密度 */
function expandYearMonths(
  year: number,
  months: number[],
  base: { isFreeMonths?: number[]; difficulty?: 1 | 2 | 3 | 4 | 5 } = {},
): IeltsSetListItem[] {
  return months.map((m, idx) => {
    const mm = String(m).padStart(2, '0');
    // 取每月第 2 个周六近似日，仅作 mock 标识
    const day = String(6 + ((m + idx) % 3) * 7).padStart(2, '0');
    const date = `${year}-${mm}-${day}`;
    return makeSet(date, {
      difficulty: base.difficulty ?? (((m % 5) + 1) as 1 | 2 | 3 | 4 | 5),
      isFree: base.isFreeMonths?.includes(m) ?? false,
      region: m % 3 === 0 ? '亚太' : '中国大陆',
    });
  });
}

export const MOCK_SETS: IeltsSetListItem[] = [
  // —— 2025 全年卷 ——
  ...expandYearMonths(2025, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], {
    isFreeMonths: [1, 2],
  }),
  // —— 2024：前 3 套保留进度状态 ——
  makeSet('2024-01-13', {
    isFree: true,
    overallStatus: 'completed',
    userScore: 7.0,
    recordId: 1001,
    subjects: [
      {
        subject: 'listening',
        questionCount: 40,
        durationMinutes: 40,
        status: 'completed',
        score: 7.5,
      },
      {
        subject: 'reading',
        questionCount: 40,
        durationMinutes: 60,
        status: 'completed',
        score: 7.0,
      },
      {
        subject: 'writing',
        questionCount: 2,
        durationMinutes: 60,
        status: 'completed',
        score: 6.5,
      },
      {
        subject: 'speaking',
        questionCount: 3,
        durationMinutes: 14,
        status: 'completed',
        score: 7.0,
      },
    ],
  }),
  makeSet('2024-02-03', {
    isFree: true,
    overallStatus: 'in_progress',
    subjects: [
      {
        subject: 'listening',
        questionCount: 40,
        durationMinutes: 40,
        status: 'completed',
        score: 6.5,
      },
      {
        subject: 'reading',
        questionCount: 40,
        durationMinutes: 60,
        status: 'in_progress',
      },
      {
        subject: 'writing',
        questionCount: 2,
        durationMinutes: 60,
        status: 'not_started',
      },
      {
        subject: 'speaking',
        questionCount: 3,
        durationMinutes: 14,
        status: 'not_started',
      },
    ],
  }),
  makeSet('2024-03-09', { isFree: true }),
  ...expandYearMonths(2024, [4, 5, 6, 7, 8, 9, 10, 11, 12]),
  // —— 2023 ——
  ...expandYearMonths(2023, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]),
  // —— 2022 抽样 ——
  ...expandYearMonths(2022, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]),
];

export function getSetDetail(setId: string): IeltsSetDetail | null {
  const item = MOCK_SETS.find((s) => s.setId === setId);
  if (!item) return null;
  const completedCount = item.subjects.filter((s) => s.status === 'completed').length;
  return {
    setId: item.setId,
    date: item.date,
    weekday: item.weekday,
    examType: item.examType,
    region: item.region,
    difficulty: item.difficulty,
    difficultyLabel: ['', '很容易', '较易', '中等', '中等偏难', '很难'][item.difficulty],
    subjects: item.subjects,
    overallProgress: completedCount / 4,
    history:
      item.recordId != null
        ? [
            {
              recordId: item.recordId,
              date: '2024-06-01 14:30',
              subjects: ['listening', 'reading', 'writing', 'speaking'],
              durationSeconds: 9900,
              totalScore: item.userScore ?? 7,
            },
          ]
        : [],
  };
}

function fillBlankQuestions(startId: number, count: number, stemPrefix: string): QuestionDto[] {
  return Array.from({ length: count }, (_, i) => ({
    id: startId + i,
    type: 'fill_blank' as const,
    content: {
      text: `${stemPrefix} 第 ${i + 1} 题：请根据音频填写答案。`,
    },
    score: 1,
    correctAnswer: `answer${i + 1}`,
  }));
}

function choiceQuestions(startId: number, count: number, stemPrefix: string): QuestionDto[] {
  return Array.from({ length: count }, (_, i) => ({
    id: startId + i,
    type: 'single_choice' as const,
    content: {
      text: `${stemPrefix} 第 ${i + 1} 题：选择正确选项。`,
      options: [
        { key: 'A', label: 'A. Option A' },
        { key: 'B', label: 'B. Option B' },
        { key: 'C', label: 'C. Option C' },
        { key: 'D', label: 'D. Option D' },
      ],
    },
    score: 1,
    correctAnswer: 'A',
  }));
}

export function getListeningPart(setId: string, part: number): ListeningPartContent {
  const partQuestions =
    part % 2 === 1
      ? fillBlankQuestions(part * 100, 10, `Listening Part ${part}`)
      : choiceQuestions(part * 100, 10, `Listening Part ${part}`);

  return {
    setId,
    part,
    audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
    durationSeconds: 480,
    transferMinutes: 10,
    questions: partQuestions,
  };
}

export function getReadingPassage(setId: string, passage: number): ReadingPassageContent {
  const titles = ['The History of Tea', 'Urban Beekeeping', 'The Science of Sleep'];
  return {
    setId,
    passage,
    title: titles[passage - 1] || `Passage ${passage}`,
    bodyHtml: `
      <p><strong>Paragraph A</strong> Tea is one of the most widely consumed beverages in the world. Its history dates back thousands of years to ancient China, where legend attributes its discovery to Emperor Shen Nong.</p>
      <p><strong>Paragraph B</strong> Over centuries, tea cultivation and trade shaped cultural practices across Asia and later Europe. The British East India Company played a key role in globalising tea consumption.</p>
      <p><strong>Paragraph C</strong> Modern research has examined the health benefits of tea polyphenols, including potential effects on cardiovascular health and cognitive function.</p>
      <p><strong>Paragraph D</strong> Today, specialty tea culture continues to evolve, with an emphasis on origin, processing methods and sustainable farming.</p>
      <p><strong>Paragraph E</strong> Understanding tea history helps explain why different regions prefer green, black or oolong varieties.</p>
    `,
    durationMinutes: 20,
    questions: [
      ...choiceQuestions(passage * 200, 5, `Reading Passage ${passage} 选择`),
      ...Array.from({ length: 5 }, (_, i) => ({
        id: passage * 200 + 50 + i,
        type: 'single_choice' as const,
        content: {
          text: `Reading Passage ${passage} 判断题 ${i + 1}：根据文章判断 True / False / Not Given。`,
          options: [
            { key: 'TRUE', label: 'True' },
            { key: 'FALSE', label: 'False' },
            { key: 'NG', label: 'Not Given' },
          ],
        },
        score: 1,
        correctAnswer: i % 3 === 0 ? 'TRUE' : i % 3 === 1 ? 'FALSE' : 'NG',
      })),
    ],
  };
}

export function getWritingTask(setId: string, task: 1 | 2): WritingTaskContent {
  if (task === 1) {
    return {
      setId,
      task: 1,
      description:
        'The chart below shows the percentage of households in owned and rented accommodation in England and Wales between 1918 and 2011. Summarise the information by selecting and reporting the main features, and make comparisons where relevant.',
      chartImageUrl: 'https://via.placeholder.com/640x360?text=IELTS+Writing+Task+1+Chart',
      wordCountMin: 150,
      durationMinutes: 20,
    };
  }
  return {
    setId,
    task: 2,
    description:
      'Some people believe that unpaid community service should be a compulsory part of high school programmes. To what extent do you agree or disagree?',
    wordCountMin: 250,
    durationMinutes: 40,
  };
}

export function getSpeakingPart(setId: string, part: number): SpeakingPartContent {
  if (part === 1) {
    return {
      setId,
      part: 1,
      durationMinutes: 5,
      questions: [
        {
          id: 301,
          type: 'speaking',
          content: { text: 'Do you work or are you a student?' },
          score: 1,
        },
        {
          id: 302,
          type: 'speaking',
          content: { text: 'What do you like most about your work/studies?' },
          score: 1,
        },
        {
          id: 303,
          type: 'speaking',
          content: { text: 'What are your plans for the future?' },
          score: 1,
        },
      ],
    };
  }
  if (part === 2) {
    return {
      setId,
      part: 2,
      durationMinutes: 4,
      prepareSeconds: 60,
      cueCard: {
        topic: 'Describe a book you recently read',
        prompts: [
          'What the book was about',
          'When you read it',
          'Why you chose it',
          'And explain how you felt about it',
        ],
      },
      questions: [
        {
          id: 304,
          type: 'speaking',
          content: { text: 'Please speak for 1–2 minutes based on the cue card.' },
          score: 1,
        },
      ],
    };
  }
  return {
    setId,
    part: 3,
    durationMinutes: 5,
    questions: [
      {
        id: 305,
        type: 'speaking',
        content: { text: 'Why do people read books in the digital age?' },
        score: 1,
      },
      {
        id: 306,
        type: 'speaking',
        content: { text: 'How might reading habits change in the future?' },
        score: 1,
      },
    ],
  };
}

export const MOCK_PRACTICE_STATS: PracticeStats = {
  totalSets: MOCK_SETS.length,
  weekPracticeCount: 3,
  averageScore: 6.8,
  streakDays: 5,
  todayPracticeCount: 1,
  estimatedBand: 7.0,
};

export function buildReport(recordId: number): IeltsPracticeReport {
  const set = MOCK_SETS.find((s) => s.recordId === recordId) ?? MOCK_SETS[0];
  return {
    recordId,
    setId: set.setId,
    title: `${set.date} 雅思练习报告`,
    generatedAt: new Date().toISOString(),
    totalScore: set.userScore ?? 7,
    bandScore: set.userScore ?? 7,
    durationSeconds: 9900,
    subjects: [
      { subject: 'listening', score: 7.5, durationSeconds: 2400, correctCount: 32, totalCount: 40 },
      { subject: 'reading', score: 7.0, durationSeconds: 3600, correctCount: 30, totalCount: 40 },
      { subject: 'writing', score: 6.5, durationSeconds: 3600 },
      { subject: 'speaking', score: 7.0, durationSeconds: 900 },
    ],
    knowledgePoints: [
      { id: 'kp1', name: 'Matching Headings', subject: 'reading', mastery: 0.55, wrongCount: 4 },
      { id: 'kp2', name: 'Form Completion', subject: 'listening', mastery: 0.7, wrongCount: 2 },
      { id: 'kp3', name: 'Task 2 Coherence', subject: 'writing', mastery: 0.5, wrongCount: 1 },
    ],
    wrongQuestions: MOCK_WRONG_QUESTIONS.slice(0, 3),
    details: Array.from({ length: 8 }, (_, i) => ({
      questionId: 101 + i,
      correct: i % 3 !== 0,
      userAnswer: i % 3 === 0 ? 'wrong' : 'answer1',
      correctAnswer: 'answer1',
      explanation: i % 3 === 0 ? '注意单复数与拼写。' : undefined,
      score: i % 3 === 0 ? 0 : 1,
    })),
    aiFeedback: {
      overall: '整体表现稳定，阅读匹配题与写作连贯性仍有提升空间。',
      dimensions: [
        { key: 'TA', label: 'Task Achievement', score: 6.5 },
        { key: 'CC', label: 'Coherence & Cohesion', score: 6.5 },
        { key: 'LR', label: 'Lexical Resource', score: 7.0 },
        { key: 'GRA', label: 'Grammatical Range', score: 6.5 },
      ],
      suggestions: [
        '阅读 Heading 匹配先抓段落主题句',
        '写作 Task 2 增加逻辑连接词',
        '听力填空注意单复数与连字符',
      ],
    },
  };
}

export const MOCK_JIJING_TREE: JijingFolderTreeNode[] = [
  { id: 1, parentId: 0, name: '听力', nodeType: 'folder', children: [] },
  { id: 2, parentId: 0, name: '阅读', nodeType: 'folder', children: [] },
  { id: 3, parentId: 0, name: '写作', nodeType: 'folder', children: [] },
  { id: 4, parentId: 0, name: '口语', nodeType: 'folder', children: [] },
];

export const MOCK_JIJING_NODES: JijingNode[] = [
  { id: 1, parentId: 0, nodeType: 'folder', name: '听力', viewCount: 0 },
  { id: 2, parentId: 0, nodeType: 'folder', name: '阅读', viewCount: 0 },
  { id: 3, parentId: 0, nodeType: 'folder', name: '写作', viewCount: 0 },
  { id: 4, parentId: 0, nodeType: 'folder', name: '口语', viewCount: 0 },
  {
    id: 11,
    parentId: 1,
    nodeType: 'article',
    name: '2024-01-13 听力机经回顾',
    viewCount: 1280,
    isFavorite: false,
  },
  {
    id: 12,
    parentId: 2,
    nodeType: 'article',
    name: '2024-01-13 阅读机经回顾',
    viewCount: 960,
    isFavorite: true,
  },
  {
    id: 13,
    parentId: 3,
    nodeType: 'article',
    name: '2024-02-03 写作机经',
    viewCount: 2100,
    isFavorite: false,
  },
  {
    id: 14,
    parentId: 4,
    nodeType: 'article',
    name: '2024-02-03 口语机经',
    viewCount: 1750,
    isFavorite: false,
  },
];

/** @deprecated 兼容旧 mock 引用 */
export const MOCK_JIJING: JijingListItem[] = MOCK_JIJING_NODES.filter(
  (n) => n.nodeType !== 'folder',
).map((n) => ({
  ...n,
  jijingId: String(n.id),
  title: n.name,
  subject: 'speaking',
  examDate: '2024-01-13',
  year: 2024,
  summary: n.name,
}));

export function getJijingNode(id: string | number): JijingNode | null {
  return MOCK_JIJING_NODES.find((n) => String(n.id) === String(id)) || null;
}

export function getJijingPreview(id: string | number): JijingPreview | null {
  const item = getJijingNode(id);
  if (!item || item.nodeType === 'folder') return null;
  return {
    ...item,
    previewType: 'article',
    previewUrl: null,
    contentHtml: `<h3>${item.name}</h3><p>考生回忆示例正文，建议结合对应真题套卷练习。</p>`,
  };
}

export function getJijingDetail(id: string): JijingDetail | null {
  const item = getJijingPreview(id);
  if (!item) return null;
  return {
    ...item,
    jijingId: String(item.id),
    title: item.name,
    relatedSetIds: [],
  };
}

export const MOCK_WRONG_QUESTIONS: WrongQuestionSummary[] = [
  {
    wqId: 'wq-1',
    questionId: 101,
    setId: '2024-01-13',
    subject: 'listening',
    stem: 'Listening Part 1 第 1 题：请根据音频填写答案。',
    wrongCount: 2,
    lastWrongAt: '2024-06-01T10:00:00Z',
    status: 'unmastered',
    knowledgePoint: 'Form Completion',
  },
  {
    wqId: 'wq-2',
    questionId: 205,
    setId: '2024-01-13',
    subject: 'reading',
    stem: 'Reading Passage 1 判断题 1：根据文章判断 True / False / Not Given。',
    wrongCount: 1,
    lastWrongAt: '2024-06-02T11:00:00Z',
    status: 'reviewing',
    knowledgePoint: 'TFNG',
  },
  {
    wqId: 'wq-3',
    questionId: 310,
    setId: '2024-02-03',
    subject: 'reading',
    stem: 'Matching Headings — Paragraph C',
    wrongCount: 3,
    lastWrongAt: '2024-06-03T09:00:00Z',
    status: 'unmastered',
    knowledgePoint: 'Matching Headings',
  },
  {
    wqId: 'wq-4',
    questionId: 401,
    setId: '2024-01-13',
    subject: 'listening',
    stem: 'Listening Part 2 地图题定位',
    wrongCount: 1,
    lastWrongAt: '2024-05-20T08:00:00Z',
    status: 'mastered',
    knowledgePoint: 'Map Labelling',
  },
];

export function getWrongQuestionDetail(wqId: string): WrongQuestionDetail | null {
  const item = MOCK_WRONG_QUESTIONS.find((w) => w.wqId === wqId);
  if (!item) return null;
  return {
    ...item,
    question: {
      id: item.questionId,
      type: 'fill_blank',
      content: { text: item.stem },
      score: 1,
      correctAnswer: 'library',
    },
    userAnswer: 'librery',
    correctAnswer: 'library',
    explanation: '注意拼写，常见错误为元音替换。',
  };
}

export const MOCK_WRONG_STATS: WrongQuestionStats = {
  total: MOCK_WRONG_QUESTIONS.length,
  unmastered: MOCK_WRONG_QUESTIONS.filter((w) => w.status === 'unmastered').length,
  reviewing: MOCK_WRONG_QUESTIONS.filter((w) => w.status === 'reviewing').length,
  mastered: MOCK_WRONG_QUESTIONS.filter((w) => w.status === 'mastered').length,
  bySubject: {
    listening: 2,
    reading: 2,
    writing: 0,
    speaking: 0,
  },
};

export const MOCK_AI_TOPICS: AITopic[] = [
  {
    id: 'topic-listening-form',
    title: '听力填空专项',
    subject: 'listening',
    difficulty: 3,
    description: '针对 Form / Note Completion 的智能练习对话。',
  },
  {
    id: 'topic-reading-tfng',
    title: '阅读判断题强化',
    subject: 'reading',
    difficulty: 4,
    description: 'True / False / Not Given 逻辑辨析。',
  },
  {
    id: 'topic-writing-task2',
    title: '写作 Task 2 论点构建',
    subject: 'writing',
    difficulty: 3,
    description: '议论文结构、论据与衔接训练。',
  },
  {
    id: 'topic-speaking-part2',
    title: '口语 Part 2 陈述',
    subject: 'speaking',
    difficulty: 3,
    description: 'Cue Card 拓展与流利度练习。',
  },
];

export const MOCK_AI_SESSIONS: AISessionSummary[] = [
  {
    sessionId: 'sess-1',
    topicId: 'topic-reading-tfng',
    topicTitle: '阅读判断题强化',
    subject: 'reading',
    updatedAt: '2024-06-10T12:00:00Z',
    messageCount: 8,
    preview: '我们来看一道 TFNG 题……',
  },
  {
    sessionId: 'sess-2',
    topicId: 'topic-writing-task2',
    topicTitle: '写作 Task 2 论点构建',
    subject: 'writing',
    updatedAt: '2024-06-08T09:30:00Z',
    messageCount: 12,
    preview: '请先给出你的立场句……',
  },
];

export function getAISessionDetail(sessionId: string): AISessionDetail | null {
  const summary = MOCK_AI_SESSIONS.find((s) => s.sessionId === sessionId);
  if (!summary) return null;
  return {
    ...summary,
    messages: [
      {
        id: 'm1',
        role: 'assistant',
        content: `你好，我们开始「${summary.topicTitle}」练习。请先告诉我你目前的目标分数。`,
        createdAt: '2024-06-10T12:00:00Z',
      },
      {
        id: 'm2',
        role: 'user',
        content: '目标 7.0，阅读目前最弱。',
        createdAt: '2024-06-10T12:01:00Z',
      },
      {
        id: 'm3',
        role: 'assistant',
        content:
          '好的。请阅读以下句子并判断：The article claims that all urban beekeepers must register with the government. 文章仅提到“many cities require registration”。你的判断是？',
        createdAt: '2024-06-10T12:01:30Z',
      },
    ],
  };
}

export const MOCK_AI_REVIEW: AIReviewRecommendation[] = [
  {
    id: 'rev-1',
    subject: 'reading',
    knowledgePointId: 'kp1',
    knowledgePointName: 'Matching Headings',
    reason: '近 3 次练习正确率低于 60%',
    difficulty: 4,
    estimatedMinutes: 25,
    questionCount: 8,
    type: 'practice',
    actionUrl: '/ielts/wrong-questions?subject=reading',
  },
  {
    id: 'rev-2',
    subject: 'listening',
    knowledgePointId: 'kp2',
    knowledgePointName: 'Form Completion',
    reason: '拼写错误反复出现',
    difficulty: 3,
    estimatedMinutes: 20,
    questionCount: 10,
    type: 'lesson',
    actionUrl: '/ielts/ai-practice?topic=topic-listening-form&kpId=kp2',
  },
  {
    id: 'rev-3',
    subject: 'writing',
    knowledgePointId: 'kp3',
    knowledgePointName: 'Task 2 Coherence',
    reason: 'AI 评分 CC 维度偏低',
    difficulty: 3,
    estimatedMinutes: 40,
    questionCount: 1,
    type: 'mock',
    actionUrl: '/ielts/practice',
  },
];

export const MOCK_LEARNING_REPORT: LearningReportOverview = {
  period: '30d',
  practiceCount: 12,
  streakDays: 5,
  overallAccuracy: 0.72,
  averageBand: 6.5,
  subjectTrend: [
    { date: '2026-05-01', listening: 0.65, reading: 0.6, writing: 0.55, speaking: 0.7 },
    { date: '2026-05-08', listening: 0.68, reading: 0.65, writing: 0.58, speaking: 0.72 },
    { date: '2026-05-15', listening: 0.72, reading: 0.7, writing: 0.62, speaking: 0.75 },
    { date: '2026-05-22', listening: 0.75, reading: 0.72, writing: null, speaking: 0.78 },
    { date: '2026-05-29', listening: 0.78, reading: 0.75, writing: 0.65, speaking: 0.8 },
  ],
  weakKnowledgePoints: [
    { id: 'kp1', name: 'Matching Headings', subject: 'reading', mastery: 0.55, wrongCount: 4 },
    { id: 'kp3', name: 'Task 2 Coherence', subject: 'writing', mastery: 0.5, wrongCount: 1 },
  ],
};

export function filterSets(params: {
  year?: string | null;
  month?: string | null;
  subject?: string | null;
  keyword?: string | null;
  page?: number;
  pageSize?: number;
}) {
  const page = params.page ?? 1;
  const pageSize = params.pageSize ?? 12;
  let rows = [...MOCK_SETS];

  if (params.year) {
    rows = rows.filter((s) => s.date.startsWith(params.year!));
  }
  if (params.month) {
    const m = params.month.padStart(2, '0');
    rows = rows.filter((s) => s.date.slice(5, 7) === m);
  }
  if (params.subject && params.subject !== 'all') {
    if (params.subject === 'set' || params.subject === 'full') {
      rows = rows.filter((s) => !s.bankType || s.bankType === 'set');
    } else {
      rows = rows.filter((s) =>
        s.bankType
          ? s.bankType === params.subject
          : s.subjects.some((sub) => sub.subject === params.subject),
      );
    }
  }
  if (params.keyword) {
    const kw = params.keyword.toLowerCase();
    rows = rows.filter(
      (s) =>
        s.date.includes(kw) ||
        s.region.toLowerCase().includes(kw) ||
        (s.examType != null && s.examType.toLowerCase().includes(kw)),
    );
  }

  const total = rows.length;
  const start = (page - 1) * pageSize;
  return {
    rows: rows.slice(start, start + pageSize),
    total,
    pageNum: page,
    pageSize,
  };
}

export { weekdays };
