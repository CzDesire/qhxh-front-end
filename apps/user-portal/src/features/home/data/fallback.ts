import type { CarouselDto, ScoreBoardCaseDto, TeacherDto, TestimonialDto } from '@qhxh/types';

export const FALLBACK_CAROUSEL: CarouselDto[] = [
  {
    id: 1,
    title: '启汇曦和 · 开启高效学习之旅',
    subtitle: '雅思 / A-Level 全科辅导，名师一对一规划',
    imageUrl:
      'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?q=80&w=2670&auto=format&fit=crop',
    linkUrl: '/courses/open',
    buttonText: '浏览公开课',
    sortOrder: 1,
    isEnabled: true,
  },
  {
    id: 2,
    title: '雅思 / A-Level 全科辅导',
    subtitle: '真题演练 + AI 批改，让提分有迹可循',
    imageUrl:
      'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?q=80&w=2670&auto=format&fit=crop',
    linkUrl: '/ielts',
    buttonText: '开始练习',
    sortOrder: 2,
    isEnabled: true,
  },
  {
    id: 3,
    title: '名师团队 一对一规划',
    subtitle: '行业深耕，陪伴每一位学生抵达目标',
    imageUrl:
      'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?q=80&w=2670&auto=format&fit=crop',
    linkUrl: '/#teachers',
    buttonText: '了解名师',
    sortOrder: 3,
    isEnabled: true,
  },
];

export const FALLBACK_TEACHERS: TeacherDto[] = [
  {
    id: 1,
    name: '李明',
    title: '雅思听力 / 口语主讲',
    avatar: '',
    subjects: ['IELTS 听力', 'IELTS 口语'],
    introduction: '10 年雅思教学经验，擅长帮助学生突破口语 6.5 瓶颈，课堂风趣且高效。',
  },
  {
    id: 2,
    name: 'Sarah Chen',
    title: 'A-Level 数学 / 物理',
    avatar: '',
    subjects: ['A-Level Math', 'A-Level Physics'],
    introduction: '英国 G5 背景，专注于 A-Level 理科逻辑搭建与真题拆解。',
  },
  {
    id: 3,
    name: '王芳',
    title: '雅思阅读 / 写作',
    avatar: '',
    subjects: ['IELTS 阅读', 'IELTS 写作'],
    introduction: '前高校英语讲师，擅长写作框架训练，帮助学员快速定位阅读考点。',
  },
  {
    id: 4,
    name: 'Michael Zhang',
    title: '雅思口语考官',
    avatar: '',
    subjects: ['IELTS 口语', '发音纠正'],
    introduction: '曾任雅思口语考官，熟悉评分细则，一对一模拟面试深受学员好评。',
  },
  {
    id: 5,
    name: '赵雪',
    title: 'A-Level 化学 / 生物',
    avatar: '',
    subjects: ['A-Level Chemistry', 'A-Level Biology'],
    introduction: '用实验思维讲透化学原理，帮助学生建立跨学科知识网络。',
  },
  {
    id: 6,
    name: '刘洋',
    title: '留学规划顾问',
    avatar: '',
    subjects: ['留学规划', '背景提升'],
    introduction: '多年留学申请经验，擅长根据学生特点定制选校与备考时间线。',
  },
];

export const FALLBACK_SCOREBOARD: ScoreBoardCaseDto[] = [
  {
    id: 1,
    studentName: '张同学',
    beforeScore: 5.5,
    afterScore: 7.0,
    examType: 'ielts',
    subject: 'IELTS 总分',
    testDate: '2026-03-15',
    comment: '从 5.5 到 7.0，感谢老师一直耐心纠正我的口语逻辑。',
  },
  {
    id: 2,
    studentName: '李同学',
    beforeScore: 6.0,
    afterScore: 7.5,
    examType: 'ielts',
    subject: 'IELTS 总分',
    testDate: '2026-04-02',
    comment: '写作框架太有用了，考试时思路清晰很多。',
  },
  {
    id: 3,
    studentName: '王同学',
    beforeScore: 5.0,
    afterScore: 6.5,
    examType: 'ielts',
    subject: 'IELTS 总分',
    testDate: '2026-02-20',
    comment: '听力精听方法让我从听不懂到能抓住关键词。',
  },
  {
    id: 4,
    studentName: '陈同学',
    beforeScore: 78,
    afterScore: 92,
    examType: 'alevel',
    subject: 'A-Level Math',
    testDate: '2026-03-28',
    comment: '数学老师把真题套路讲得很透，考试时节省了很多时间。',
  },
  {
    id: 5,
    studentName: '刘同学',
    beforeScore: 6.0,
    afterScore: 7.0,
    examType: 'ielts',
    subject: 'IELTS 总分',
    testDate: '2026-05-10',
    comment: '口语模考让我提前适应了考场节奏，不再紧张。',
  },
];

export const FALLBACK_TESTIMONIALS: TestimonialDto[] = [
  {
    id: 1,
    nickname: '小 A',
    rating: 5,
    content:
      '课程内容很系统，老师会根据我的弱项调整练习计划，两个月雅思从 5.5 提到 7.0，超出预期！',
    courseName: '雅思 1 对 1',
  },
  {
    id: 2,
    nickname: 'Maggie',
    rating: 5,
    content: 'A-Level 数学的专题讲解非常清晰，搭配真题训练，考前复习效率提高了很多。',
    courseName: 'A-Level 数学强化',
  },
  {
    id: 3,
    nickname: 'Jason',
    rating: 4,
    content: '公开课干货满满，每次都能学到实用的解题技巧，已经推荐给同学了。',
    courseName: '雅思公开课',
  },
  {
    id: 4,
    nickname: 'Vivian',
    rating: 5,
    content: '教辅资料整理得很用心，错题集功能帮我节省了大量整理时间，备考更有方向感。',
    courseName: '雅思真题库',
  },
];
