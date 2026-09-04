import type {
  AlevelKnowledgeNode,
  AlevelPaperDto,
  AlevelPaperListItem,
  AlevelPhotoCorrectionResult,
  AlevelPhotoHistoryItem,
  AlevelRecentActivity,
  AlevelReportDto,
  AlevelSubject,
  AlevelSubjectMeta,
} from '@qhxh/types';
import type { QuestionDto } from '@qhxh/types';

export const MOCK_ALEVEL_SUBJECTS: AlevelSubjectMeta[] = [
  {
    id: 'math',
    name: '数学',
    description: '纯数、统计与力学，覆盖代数、微积分与概率核心考点。',
    category: 'science',
    questionCount: 428,
    setCount: 36,
    knowledgePointCount: 48,
    latestSeason: '2024 夏季',
  },
  {
    id: 'physics',
    name: '物理',
    description: '力学、电学、波动与现代物理，强调公式推导与实验分析。',
    category: 'science',
    questionCount: 312,
    setCount: 28,
    knowledgePointCount: 42,
    latestSeason: '2024 夏季',
  },
  {
    id: 'chemistry',
    name: '化学',
    description: '有机/无机/物理化学，侧重反应机理与计算题训练。',
    category: 'science',
    questionCount: 286,
    setCount: 24,
    knowledgePointCount: 39,
    latestSeason: '2024 冬季',
  },
  {
    id: 'biology',
    name: '生物',
    description: '细胞、遗传、生态与生理系统，适合图文综合题练习。',
    category: 'science',
    questionCount: 254,
    setCount: 22,
    knowledgePointCount: 35,
    latestSeason: '2024 夏季',
  },
  {
    id: 'economics',
    name: '经济',
    description: '微观与宏观经济学，图表解读与写作论证并重。',
    category: 'humanities',
    questionCount: 198,
    setCount: 18,
    knowledgePointCount: 28,
    latestSeason: '2024 冬季',
  },
];

function makeChoice(
  id: number,
  text: string,
  options: string[],
  answer: string,
  score = 5,
): QuestionDto {
  return {
    id,
    type: 'single_choice',
    score,
    correctAnswer: answer,
    content: {
      text,
      options: options.map((label, idx) => ({
        key: String.fromCharCode(65 + idx),
        label,
      })),
    },
  };
}

function makeEssay(id: number, text: string, score = 15): QuestionDto {
  return {
    id,
    type: 'essay',
    score,
    content: { text },
  };
}

function makeFill(id: number, text: string, answer: string, score = 4): QuestionDto {
  return {
    id,
    type: 'fill_blank',
    score,
    correctAnswer: answer,
    content: { text },
  };
}

const PAPER_DEFS: Omit<AlevelPaperDto, 'questions'>[] = [
  {
    id: 1001,
    title: 'Cambridge A-Level Mathematics 9709 · Paper 1 (P1)',
    subject: 'math',
    year: 2024,
    season: 'summer',
    paperNumber: 'P1',
    allowsImageAnswer: true,
    durationSeconds: 5400,
    totalScore: 75,
    difficulty: 3,
    isFree: true,
    practiced: true,
    lastScore: 62,
    questionCount: 6,
    knowledgePoints: ['代数', '微积分', '三角函数'],
  },
  {
    id: 1002,
    title: 'Cambridge A-Level Mathematics 9709 · Paper 3 (P3)',
    subject: 'math',
    year: 2024,
    season: 'winter',
    paperNumber: 'P3',
    allowsImageAnswer: true,
    durationSeconds: 6300,
    totalScore: 75,
    difficulty: 4,
    isFree: false,
    practiced: false,
    questionCount: 6,
    knowledgePoints: ['复数', '微分方程', '向量'],
  },
  {
    id: 1003,
    title: 'Cambridge A-Level Mathematics 9709 · Paper 4 (Mechanics)',
    subject: 'math',
    year: 2023,
    season: 'summer',
    paperNumber: 'P4',
    allowsImageAnswer: true,
    durationSeconds: 4500,
    totalScore: 50,
    difficulty: 3,
    isFree: true,
    practiced: false,
    questionCount: 5,
    knowledgePoints: ['力学', '运动学', '能量守恒'],
  },
  {
    id: 2001,
    title: 'Cambridge A-Level Physics 9702 · Paper 1 MCQ',
    subject: 'physics',
    year: 2024,
    season: 'summer',
    paperNumber: 'P1',
    allowsImageAnswer: false,
    durationSeconds: 3600,
    totalScore: 40,
    difficulty: 2,
    isFree: true,
    practiced: true,
    lastScore: 28,
    questionCount: 8,
    knowledgePoints: ['力学', '电学'],
  },
  {
    id: 2002,
    title: 'Cambridge A-Level Physics 9702 · Paper 2 AS Structured',
    subject: 'physics',
    year: 2024,
    season: 'winter',
    paperNumber: 'P2',
    allowsImageAnswer: true,
    durationSeconds: 4500,
    totalScore: 60,
    difficulty: 3,
    isFree: false,
    practiced: false,
    questionCount: 6,
    knowledgePoints: ['波动', '电磁学', '实验设计'],
  },
  {
    id: 2003,
    title: 'Cambridge A-Level Physics 9702 · Paper 4 A2 Structured',
    subject: 'physics',
    year: 2023,
    season: 'summer',
    paperNumber: 'P4',
    allowsImageAnswer: true,
    durationSeconds: 7200,
    totalScore: 100,
    difficulty: 4,
    isFree: false,
    practiced: false,
    questionCount: 7,
    knowledgePoints: ['现代物理', '磁场', '量子'],
  },
  {
    id: 3001,
    title: 'Cambridge A-Level Chemistry 9701 · Paper 1 MCQ',
    subject: 'chemistry',
    year: 2024,
    season: 'summer',
    paperNumber: 'P1',
    allowsImageAnswer: false,
    durationSeconds: 3600,
    totalScore: 40,
    difficulty: 2,
    isFree: true,
    practiced: false,
    questionCount: 8,
    knowledgePoints: ['原子结构', '化学键'],
  },
  {
    id: 3002,
    title: 'Cambridge A-Level Chemistry 9701 · Paper 2 AS Structured',
    subject: 'chemistry',
    year: 2023,
    season: 'winter',
    paperNumber: 'P2',
    allowsImageAnswer: true,
    durationSeconds: 4500,
    totalScore: 60,
    difficulty: 3,
    isFree: false,
    practiced: true,
    lastScore: 45,
    questionCount: 6,
    knowledgePoints: ['有机化学', '计算题'],
  },
  {
    id: 4001,
    title: 'Cambridge A-Level Biology 9700 · Paper 1 MCQ',
    subject: 'biology',
    year: 2024,
    season: 'summer',
    paperNumber: 'P1',
    allowsImageAnswer: false,
    durationSeconds: 3600,
    totalScore: 40,
    difficulty: 2,
    isFree: true,
    practiced: false,
    questionCount: 8,
    knowledgePoints: ['细胞结构', '生物分子'],
  },
  {
    id: 4002,
    title: 'Cambridge A-Level Biology 9700 · Paper 2 AS Structured',
    subject: 'biology',
    year: 2023,
    season: 'summer',
    paperNumber: 'P2',
    allowsImageAnswer: true,
    durationSeconds: 4500,
    totalScore: 60,
    difficulty: 3,
    isFree: false,
    practiced: false,
    questionCount: 6,
    knowledgePoints: ['遗传', '呼吸作用'],
  },
  {
    id: 5001,
    title: 'Cambridge A-Level Economics 9708 · Paper 1 MCQ',
    subject: 'economics',
    year: 2024,
    season: 'winter',
    paperNumber: 'P1',
    allowsImageAnswer: false,
    durationSeconds: 3600,
    totalScore: 30,
    difficulty: 2,
    isFree: true,
    practiced: false,
    questionCount: 6,
    knowledgePoints: ['供需', '市场结构'],
  },
  {
    id: 5002,
    title: 'Cambridge A-Level Economics 9708 · Paper 2 Data Response',
    subject: 'economics',
    year: 2023,
    season: 'summer',
    paperNumber: 'P2',
    allowsImageAnswer: true,
    durationSeconds: 5400,
    totalScore: 40,
    difficulty: 3,
    isFree: false,
    practiced: false,
    questionCount: 5,
    knowledgePoints: ['宏观指标', '政策分析'],
  },
];

function buildQuestions(paper: Omit<AlevelPaperDto, 'questions'>): QuestionDto[] {
  const base = paper.id * 10;
  switch (paper.subject) {
    case 'math':
      return [
        makeChoice(
          base + 1,
          '若 f(x) = 2x³ − 5x + 1，求 f′(x)。',
          ['6x² − 5', '6x² + 5', '2x² − 5', '6x − 5'],
          'A',
        ),
        makeFill(base + 2, '解方程：x² − 5x + 6 = 0（从小到大，用逗号分隔）', '2,3'),
        makeEssay(base + 3, '证明：对任意正整数 n，n³ − n 能被 6 整除。请写出完整证明步骤。', 12),
        makeChoice(
          base + 4,
          '函数 y = e^{2x} 在 x = 0 处的切线斜率为？',
          ['1', '2', 'e', '0'],
          'B',
        ),
        makeEssay(
          base + 5,
          '一质点沿直线运动，位移 s = t³ − 6t² + 9t（单位 m，t 为秒）。求 t = 2 时的速度与加速度，并判断运动状态。',
          15,
        ),
        makeEssay(base + 6, '求 ∫(3x² + 2x − 1) dx，并写出不定积分通解。', 10),
      ].slice(0, paper.questionCount);
    case 'physics':
      return [
        makeChoice(
          base + 1,
          '物体做匀加速直线运动，初速度 2 m/s，加速度 3 m/s²，4 s 后速度为？',
          ['10 m/s', '12 m/s', '14 m/s', '16 m/s'],
          'C',
        ),
        makeChoice(
          base + 2,
          '关于电场线，下列说法正确的是？',
          [
            '电场线越密，场强越大',
            '电场线可以相交',
            '正电荷沿电场线反向受力',
            '电场线是实际存在的轨迹',
          ],
          'A',
        ),
        makeFill(base + 3, '光在真空中的速度约为 ____ × 10⁸ m/s（填数字）', '3'),
        makeEssay(
          base + 4,
          '一弹簧振子振幅为 A，弹簧劲度系数为 k，质量为 m。写出最大动能表达式并说明理由。',
          12,
        ),
        makeEssay(
          base + 5,
          '简述光电效应的实验现象，并解释为什么经典波动理论无法说明截止频率。',
          14,
        ),
        makeEssay(base + 6, '设计实验验证欧姆定律，写出器材、步骤与误差来源分析。', 16),
        makeChoice(base + 7, '下列哪一项属于矢量？', ['质量', '温度', '动量', '时间'], 'C'),
        makeEssay(base + 8, '解释为什么卫星在椭圆轨道近地点速度最大。', 10),
      ].slice(0, paper.questionCount);
    case 'chemistry':
      return [
        makeChoice(base + 1, '下列分子中键角最大的是？', ['CH₄', 'NH₃', 'H₂O', 'CO₂'], 'D'),
        makeChoice(
          base + 2,
          '元素周期表中，同一周期从左到右原子半径总体？',
          ['增大', '减小', '先增后减', '不变'],
          'B',
        ),
        makeFill(base + 3, 'NaCl 的摩尔质量约为 ____ g/mol（整数）', '58'),
        makeEssay(base + 4, '写出乙醇与浓硫酸在 170°C 反应的主产物与反应类型。', 10),
        makeEssay(base + 5, '解释为什么 HF 的沸点高于 HCl。', 12),
        makeEssay(base + 6, '完成并配平：KMnO₄ + HCl → MnCl₂ + Cl₂ + …（酸性条件）', 14),
        makeChoice(base + 7, '下列属于强电解质的是？', ['氨水', '醋酸', '氢氧化钠', '葡萄糖'], 'C'),
        makeEssay(base + 8, '比较 SN1 与 SN2 反应机理的差异，并各举一例。', 12),
      ].slice(0, paper.questionCount);
    case 'biology':
      return [
        makeChoice(
          base + 1,
          '线粒体的主要功能是？',
          ['光合作用', '有氧呼吸', '蛋白质合成', '脂质储存'],
          'B',
        ),
        makeChoice(
          base + 2,
          'DNA 双螺旋中与腺嘌呤配对的是？',
          ['鸟嘌呤', '胞嘧啶', '胸腺嘧啶', '尿嘧啶'],
          'C',
        ),
        makeFill(base + 3, '人体正常血糖浓度约为 ____ mmol/L 量级（填 4-6 或 5）', '5'),
        makeEssay(base + 4, '比较有丝分裂与减数分裂在染色体行为上的主要差异。', 12),
        makeEssay(base + 5, '说明酶的专一性及影响酶活性的主要因素。', 12),
        makeEssay(base + 6, '解释自然选择如何导致种群基因频率改变。', 14),
        makeChoice(
          base + 7,
          '下列属于原核生物的是？',
          ['酵母菌', '大肠杆菌', '草履虫', '蘑菇'],
          'B',
        ),
        makeEssay(base + 8, '简述免疫系统中体液免疫的基本过程。', 12),
      ].slice(0, paper.questionCount);
    case 'economics':
    default:
      return [
        makeChoice(
          base + 1,
          '需求定律表明，其他条件不变时，价格上升将导致？',
          ['需求量上升', '需求量下降', '供给量下降', '需求曲线右移'],
          'B',
        ),
        makeChoice(
          base + 2,
          '下列属于公共品特征的是？',
          ['竞争性与排他性', '非竞争性与非排他性', '仅非竞争性', '仅非排他性'],
          'B',
        ),
        makeFill(base + 3, 'CPI 是衡量 ____ 的常用指标（填：通货膨胀/物价水平）', '通货膨胀'),
        makeEssay(base + 4, '用供需图解释最低限价政策对市场均衡的影响。', 12),
        makeEssay(base + 5, '比较财政政策与货币政策在应对衰退时的优缺点。', 14),
        makeEssay(base + 6, '分析垄断市场为何通常造成无谓损失。', 12),
      ].slice(0, paper.questionCount);
  }
}

export const MOCK_ALEVEL_PAPERS: AlevelPaperDto[] = PAPER_DEFS.map((p) => ({
  ...p,
  questions: buildQuestions(p),
}));

export function toPaperListItem(paper: AlevelPaperDto): AlevelPaperListItem {
  return {
    id: paper.id,
    title: paper.title,
    subject: paper.subject,
    year: paper.year,
    season: paper.season,
    paperNumber: paper.paperNumber,
    allowsImageAnswer: paper.allowsImageAnswer,
    durationSeconds: paper.durationSeconds,
    totalScore: paper.totalScore,
    difficulty: paper.difficulty,
    isFree: paper.isFree,
    practiced: Boolean(paper.practiced),
    lastScore: paper.lastScore,
    questionCount: paper.questionCount,
    knowledgePoints: paper.knowledgePoints ?? [],
  };
}

export function filterAlevelPapers(params: {
  subject?: string | null;
  year?: string | null;
  season?: string | null;
  keyword?: string | null;
  freeOnly?: boolean;
}): AlevelPaperListItem[] {
  let rows = MOCK_ALEVEL_PAPERS.map(toPaperListItem);
  if (params.subject) {
    rows = rows.filter((p) => p.subject === params.subject);
  }
  if (params.year) {
    rows = rows.filter((p) => String(p.year) === params.year);
  }
  if (params.season) {
    rows = rows.filter((p) => p.season === params.season);
  }
  if (params.keyword) {
    const kw = params.keyword.toLowerCase();
    rows = rows.filter(
      (p) =>
        p.title.toLowerCase().includes(kw) ||
        p.knowledgePoints.some((k) => k.toLowerCase().includes(kw)),
    );
  }
  if (params.freeOnly) {
    rows = rows.filter((p) => p.isFree);
  }
  return rows.sort((a, b) => b.year - a.year || a.subject.localeCompare(b.subject));
}

export function getAlevelPaper(id: number): AlevelPaperDto | undefined {
  return MOCK_ALEVEL_PAPERS.find((p) => p.id === id);
}

export const MOCK_ALEVEL_RECENT: AlevelRecentActivity[] = [
  {
    id: 'act-1',
    type: 'practice',
    title: 'Mathematics 9709 · Paper 1',
    subtitle: '得分 62 / 75',
    createdAt: '2024-12-18T10:20:00Z',
    href: '/alevel/report/9001',
  },
  {
    id: 'act-2',
    type: 'correction',
    title: '拍照批改 · 物理力学题',
    subtitle: 'AI 评分 14 / 20',
    createdAt: '2024-12-17T16:05:00Z',
    href: '/alevel/photo-upload/result/photo-1',
  },
  {
    id: 'act-3',
    type: 'report',
    title: 'Chemistry Paper 2 练习报告',
    subtitle: '知识点掌握度已更新',
    createdAt: '2024-12-15T09:40:00Z',
    href: '/alevel/report/9002',
  },
];

export const MOCK_ALEVEL_REPORTS: AlevelReportDto[] = [
  {
    recordId: 9001,
    paperId: 1001,
    title: 'Cambridge A-Level Mathematics 9709 · Paper 1 (P1)',
    subject: 'math',
    score: 62,
    totalScore: 75,
    aiFeedback:
      '整体表现良好。选择题与填空题正确率高；证明题逻辑完整但个别步骤缺少充分说明。建议加强微分方程与向量综合题训练。',
    requestId: 'req-alevel-9001',
    manualReview: false,
    createdAt: '2024-12-18T10:25:00Z',
    corrections: [
      {
        questionId: 10011,
        score: 5,
        maxScore: 5,
        comment: '导数计算正确。',
        knowledgePoints: ['微积分'],
      },
      {
        questionId: 10012,
        score: 4,
        maxScore: 4,
        comment: '因式分解正确。',
        knowledgePoints: ['代数'],
      },
      {
        questionId: 10013,
        score: 9,
        maxScore: 12,
        comment: '证明思路正确，中间一步建议补充“n(n−1)(n+1) 为连续三整数”的说明。',
        knowledgePoints: ['数论'],
      },
      {
        questionId: 10014,
        score: 5,
        maxScore: 5,
        comment: '切线斜率计算正确。',
        knowledgePoints: ['微积分'],
      },
      {
        questionId: 10015,
        score: 12,
        maxScore: 15,
        comment: '速度加速度计算正确，运动状态描述略简略。',
        knowledgePoints: ['力学'],
      },
      {
        questionId: 10016,
        score: 10,
        maxScore: 10,
        comment: '不定积分完整。',
        knowledgePoints: ['微积分'],
      },
    ],
    knowledgeStats: [
      { name: '微积分', mastery: 88 },
      { name: '代数', mastery: 92 },
      { name: '数论', mastery: 70 },
      { name: '力学', mastery: 78 },
    ],
  },
  {
    recordId: 9002,
    paperId: 3002,
    title: 'Cambridge A-Level Chemistry 9701 · Paper 2 AS Structured',
    subject: 'chemistry',
    score: 45,
    totalScore: 60,
    aiFeedback: '有机反应机理掌握较好，计算题单位换算需注意。建议复盘氧化还原配平专项。',
    requestId: 'req-alevel-9002',
    manualReview: false,
    createdAt: '2024-12-15T09:45:00Z',
    corrections: [
      { questionId: 30021, score: 5, maxScore: 5, comment: '正确。' },
      { questionId: 30022, score: 5, maxScore: 5, comment: '正确。' },
      { questionId: 30023, score: 3, maxScore: 4, comment: '数值接近，建议记忆更精确。' },
      { questionId: 30024, score: 8, maxScore: 10, comment: '主产物正确，反应类型表述可更规范。' },
      { questionId: 30025, score: 10, maxScore: 12, comment: '氢键解释到位。' },
      { questionId: 30026, score: 14, maxScore: 14, comment: '配平完整。' },
    ],
    knowledgeStats: [
      { name: '有机化学', mastery: 80 },
      { name: '计算题', mastery: 72 },
      { name: '化学键', mastery: 85 },
    ],
  },
];

export function getAlevelReport(recordId: number): AlevelReportDto | undefined {
  return MOCK_ALEVEL_REPORTS.find((r) => r.recordId === recordId);
}

export function buildAlevelReportFromSubmit(input: {
  paperId?: number;
  result?: {
    score: number;
    maxScore: number;
    feedback: string;
    requestId: string;
    corrections: { questionId: number; score: number; comment: string }[];
  };
}): AlevelReportDto {
  const paper = getAlevelPaper(input.paperId ?? 1001);
  const result = input.result;
  const recordId = 9100 + Math.floor(Math.random() * 800);
  return {
    recordId,
    paperId: paper?.id ?? 1001,
    title: paper?.title ?? 'A-Level 练习报告',
    subject: paper?.subject,
    score: result?.score ?? 70,
    totalScore: result?.maxScore ?? paper?.totalScore ?? 100,
    aiFeedback: result?.feedback ?? 'AI 批改完成，请结合解析巩固薄弱知识点。',
    requestId: result?.requestId ?? `req-alevel-${recordId}`,
    manualReview:
      (result?.feedback ?? '').includes('人工') || (result?.feedback ?? '').includes('Manual'),
    createdAt: new Date().toISOString(),
    corrections:
      result?.corrections?.map((c) => ({
        questionId: c.questionId,
        score: c.score,
        comment: c.comment,
      })) ??
      paper?.questions.map((q) => ({
        questionId: q.id,
        score: Math.round(q.score * 0.8),
        maxScore: q.score,
        comment: '答案基本正确，细节可再完善。',
      })) ??
      [],
    knowledgeStats: (paper?.knowledgePoints ?? ['综合']).map((name, i) => ({
      name,
      mastery: 70 + ((i * 7) % 25),
    })),
  };
}

export const MOCK_ALEVEL_KNOWLEDGE: Record<AlevelSubject, AlevelKnowledgeNode[]> = {
  further_math: [],
  math: [
    {
      id: 'math-algebra',
      name: '代数',
      description: '方程、不等式、多项式与数列。',
      questionCount: 86,
      mastery: 82,
      children: [
        { id: 'math-algebra-eq', name: '方程与不等式', questionCount: 32, mastery: 88 },
        { id: 'math-algebra-seq', name: '数列', questionCount: 24, mastery: 76 },
        { id: 'math-algebra-poly', name: '多项式', questionCount: 30, mastery: 80 },
      ],
    },
    {
      id: 'math-calc',
      name: '微积分',
      description: '求导、积分与微分方程。',
      questionCount: 112,
      mastery: 74,
      children: [
        { id: 'math-calc-diff', name: '微分', questionCount: 48, mastery: 82 },
        { id: 'math-calc-int', name: '积分', questionCount: 44, mastery: 70 },
        { id: 'math-calc-de', name: '微分方程', questionCount: 20, mastery: 62 },
      ],
    },
    {
      id: 'math-trig',
      name: '三角函数',
      description: '恒等变换、方程与图像。',
      questionCount: 54,
      mastery: 79,
      children: [
        { id: 'math-trig-id', name: '恒等式', questionCount: 28, mastery: 81 },
        { id: 'math-trig-eq', name: '三角方程', questionCount: 26, mastery: 76 },
      ],
    },
  ],
  physics: [
    {
      id: 'phy-mech',
      name: '力学',
      description: '运动学、牛顿定律与能量。',
      questionCount: 96,
      mastery: 77,
      children: [
        { id: 'phy-mech-kin', name: '运动学', questionCount: 34, mastery: 84 },
        { id: 'phy-mech-dyn', name: '动力学', questionCount: 36, mastery: 72 },
        { id: 'phy-mech-energy', name: '能量与动量', questionCount: 26, mastery: 75 },
      ],
    },
    {
      id: 'phy-em',
      name: '电磁学',
      description: '电场、电路与磁场。',
      questionCount: 88,
      mastery: 68,
      children: [
        { id: 'phy-em-field', name: '电场', questionCount: 30, mastery: 70 },
        { id: 'phy-em-circuit', name: '电路', questionCount: 32, mastery: 74 },
        { id: 'phy-em-mag', name: '磁场', questionCount: 26, mastery: 60 },
      ],
    },
  ],
  chemistry: [
    {
      id: 'chem-organic',
      name: '有机化学',
      description: '官能团、反应机理与合成。',
      questionCount: 90,
      mastery: 71,
      children: [
        { id: 'chem-organic-func', name: '官能团', questionCount: 40, mastery: 78 },
        { id: 'chem-organic-mech', name: '反应机理', questionCount: 50, mastery: 65 },
      ],
    },
    {
      id: 'chem-physical',
      name: '物理化学',
      description: '热力学、平衡与动力学。',
      questionCount: 64,
      mastery: 69,
    },
  ],
  biology: [
    {
      id: 'bio-cell',
      name: '细胞生物学',
      description: '细胞结构、膜运输与分裂。',
      questionCount: 72,
      mastery: 80,
      children: [
        { id: 'bio-cell-struct', name: '细胞结构', questionCount: 34, mastery: 85 },
        { id: 'bio-cell-div', name: '细胞分裂', questionCount: 38, mastery: 76 },
      ],
    },
    {
      id: 'bio-gene',
      name: '遗传学',
      description: '孟德尔定律、DNA 与基因表达。',
      questionCount: 66,
      mastery: 73,
    },
  ],
  economics: [
    {
      id: 'eco-micro',
      name: '微观经济学',
      description: '供需、弹性与市场结构。',
      questionCount: 70,
      mastery: 76,
      children: [
        { id: 'eco-micro-demand', name: '供需分析', questionCount: 36, mastery: 82 },
        { id: 'eco-micro-market', name: '市场结构', questionCount: 34, mastery: 70 },
      ],
    },
    {
      id: 'eco-macro',
      name: '宏观经济学',
      description: '增长、通胀与政策。',
      questionCount: 58,
      mastery: 68,
    },
  ],
};

export const MOCK_PHOTO_HISTORY: AlevelPhotoHistoryItem[] = [
  {
    id: 'photo-1',
    imageUrl: '/course-alevel.svg',
    subject: 'physics',
    status: 'completed',
    score: 14,
    maxScore: 20,
    createdAt: '2024-12-17T16:05:00Z',
  },
  {
    id: 'photo-2',
    imageUrl: '/course-alevel.svg',
    subject: 'math',
    status: 'completed',
    score: 11,
    maxScore: 15,
    createdAt: '2024-12-12T11:20:00Z',
  },
  {
    id: 'photo-3',
    imageUrl: '/course-alevel.svg',
    subject: 'chemistry',
    status: 'manual_review',
    createdAt: '2024-12-10T08:15:00Z',
  },
];

export const MOCK_PHOTO_RESULTS: Record<string, AlevelPhotoCorrectionResult> = {
  'photo-1': {
    id: 'photo-1',
    imageUrl: '/course-alevel.svg',
    subject: 'physics',
    status: 'completed',
    recognizedText:
      '一质量为 2 kg 的物体从静止开始做匀加速直线运动，4 s 内位移 32 m。求加速度与 4 s 末速度。',
    score: 14,
    maxScore: 20,
    feedback:
      '公式选择正确，计算过程基本完整。末速度求解正确，但单位书写不够规范，建议在每一步标明 SI 单位。',
    breakdown: [
      { point: '正确列出运动学公式', score: 4, maxScore: 4, status: 'correct' },
      { point: '加速度计算', score: 5, maxScore: 6, status: 'partial' },
      { point: '末速度计算', score: 5, maxScore: 6, status: 'partial' },
      { point: '单位与表述规范', score: 0, maxScore: 4, status: 'wrong' },
    ],
    knowledgePoints: ['运动学', '匀加速直线运动'],
    difficulty: 2,
    referenceAnswer: '由 s = ut + ½at²，u=0，s=32，t=4 → a = 4 m/s²；v = u + at = 16 m/s。',
    steps: [
      '确认初速度 u = 0，位移 s = 32 m，时间 t = 4 s',
      '代入 s = ut + ½at² 得 a = 2s/t² = 4 m/s²',
      '由 v = u + at 得 v = 16 m/s',
      '检查单位与有效数字',
    ],
    requestId: 'req-photo-1',
    createdAt: '2024-12-17T16:05:00Z',
  },
  'photo-2': {
    id: 'photo-2',
    imageUrl: '/course-alevel.svg',
    subject: 'math',
    status: 'completed',
    recognizedText: '求函数 f(x) = x³ − 3x + 2 的驻点，并判断其性质。',
    score: 11,
    maxScore: 15,
    feedback: '求导与驻点求解正确；二阶导数判别可写得更完整。',
    breakdown: [
      { point: '求导', score: 4, maxScore: 4, status: 'correct' },
      { point: '驻点求解', score: 5, maxScore: 5, status: 'correct' },
      { point: '性质判断', score: 2, maxScore: 6, status: 'partial' },
    ],
    knowledgePoints: ['微积分', '函数极值'],
    difficulty: 3,
    referenceAnswer: "f'(x)=3x²−3=0 → x=±1；f''(x)=6x，故 x=1 极小，x=−1 极大。",
    steps: ['求导', '令导函数为 0 求驻点', '二阶导判别', '写出结论'],
    requestId: 'req-photo-2',
    createdAt: '2024-12-12T11:20:00Z',
  },
};

export function createPhotoCorrection(input: {
  imageUrl: string;
  subject?: AlevelSubject;
}): AlevelPhotoCorrectionResult {
  const id = `photo-${Date.now()}`;
  const result: AlevelPhotoCorrectionResult = {
    id,
    imageUrl: input.imageUrl,
    subject: input.subject ?? 'math',
    status: 'completed',
    recognizedText: '（演示）已识别题目文本。实际环境将由 OCR + AI 返回完整题干。',
    score: 12,
    maxScore: 15,
    feedback: '解题思路正确，建议补充中间推导步骤并注意单位/符号规范。',
    breakdown: [
      { point: '题目理解', score: 3, maxScore: 3, status: 'correct' },
      { point: '关键步骤', score: 6, maxScore: 8, status: 'partial' },
      { point: '最终答案', score: 3, maxScore: 4, status: 'partial' },
    ],
    knowledgePoints: ['综合应用'],
    difficulty: 3,
    referenceAnswer: '（演示）参考答案将根据题目自动生成。',
    steps: ['审题', '列出关键公式/定理', '逐步求解', '检验与规范书写'],
    requestId: `req-${id}`,
    createdAt: new Date().toISOString(),
  };
  MOCK_PHOTO_RESULTS[id] = result;
  MOCK_PHOTO_HISTORY.unshift({
    id,
    imageUrl: input.imageUrl,
    subject: result.subject,
    status: result.status,
    score: result.score,
    maxScore: result.maxScore,
    createdAt: result.createdAt,
  });
  return result;
}
