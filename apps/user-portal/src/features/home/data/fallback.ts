import type { CarouselDto, ScoreBoardCaseDto, TeacherDto, TestimonialDto } from '@qhxh/types';

export const FALLBACK_CAROUSEL: CarouselDto[] = [
  {
    id: 1,
    title: '启汇曦和 · 开启高效学习之旅',
    subtitle: '雅思与 A-Level 全科辅导，名师一对一规划，用结果建立信任',
    imageUrl: '/hero/hero-enterprise-trust.jpg',
    linkUrl: '/courses?exam=ielts&form=open',
    buttonText: '浏览公开课',
    sortOrder: 1,
    isEnabled: true,
  },
  {
    id: 2,
    title: '雅思 / A-Level 全科辅导',
    subtitle: '真题演练 + AI 批改，让提分有迹可循',
    imageUrl: '/hero/hero-enterprise-trust.jpg',
    linkUrl: '/ielts/practice',
    buttonText: '开始练习',
    sortOrder: 2,
    isEnabled: true,
  },
  {
    id: 3,
    title: '名师团队 一对一规划',
    subtitle: '行业深耕，陪伴每一位学生抵达目标',
    imageUrl: '/hero/hero-enterprise-trust.jpg',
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
    avatar: '/teachers/teacher-01-liming.jpg',
    subjects: ['IELTS 听力', 'IELTS 口语'],
    introduction: '10 年雅思教学经验，擅长帮助学生突破口语 6.5 瓶颈，课堂风趣且高效。',
  },
  {
    id: 2,
    name: 'Sarah Chen',
    title: 'A-Level 数学 / 物理',
    avatar: '/teachers/teacher-02-sarah.jpg',
    subjects: ['A-Level Math', 'A-Level Physics'],
    introduction: '英国 G5 背景，专注于 A-Level 理科逻辑搭建与真题拆解。',
  },
  {
    id: 3,
    name: '王芳',
    title: '雅思阅读 / 写作',
    avatar: '/teachers/teacher-03-wangfang.jpg',
    subjects: ['IELTS 阅读', 'IELTS 写作'],
    introduction: '前高校英语讲师，擅长写作框架训练，帮助学员快速定位阅读考点。',
  },
  {
    id: 4,
    name: 'Michael Zhang',
    title: '雅思口语考官',
    avatar: '/teachers/teacher-04-michael.jpg',
    subjects: ['IELTS 口语', '发音纠正'],
    introduction: '曾任雅思口语考官，熟悉评分细则，一对一模拟面试深受学员好评。',
  },
  {
    id: 5,
    name: '赵雪',
    title: 'A-Level 化学 / 生物',
    avatar: '/teachers/teacher-05-zhaoxue.jpg',
    subjects: ['A-Level Chemistry', 'A-Level Biology'],
    introduction: '用实验思维讲透化学原理，帮助学生建立跨学科知识网络。',
  },
  {
    id: 6,
    name: '刘洋',
    title: '留学规划顾问',
    avatar: '/teachers/teacher-06-liuyang.jpg',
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
      '课程内容很系统，老师会根据我的弱项调整练习计划。听力精听、口语逻辑、写作框架一步步拆开练，两个月雅思从 5.5 提到 7.0，真的超出预期。最喜欢的是每次课后都有可执行的反馈，不再是盲目刷题。',
    courseName: '雅思 1 对 1',
    avatar: '/students/student-01.jpg',
  },
  {
    id: 2,
    nickname: 'Maggie',
    rating: 5,
    content:
      'A-Level 数学的专题讲解非常清晰，从基础定义到真题套路都串起来了。搭配错题复盘和周测，考前复习效率提高了很多，不再对着厚厚的课本发慌。老师讲思路比单纯对答案有用太多。',
    courseName: 'A-Level 数学强化',
    avatar: '/students/student-03.jpg',
  },
  {
    id: 3,
    nickname: 'Jason',
    rating: 5,
    content:
      '公开课干货满满，每次都能学到实用的解题技巧和考场节奏把控。老师会用真实案例拆解踩分点，已经推荐给好几个同学了。零基础进来也不怕，跟播两三次就摸到门道。',
    courseName: '雅思公开课',
    avatar: '/students/student-02.jpg',
  },
  {
    id: 4,
    nickname: 'Vivian',
    rating: 5,
    content:
      '教辅资料整理得很用心，知识点、易错点和范例都分好类。错题集功能帮我节省了大量整理时间，备考更有方向感。复习周直接按薄弱项过一遍，效率比自己摸索高很多。',
    courseName: '雅思真题库',
    avatar: '/students/student-05.jpg',
  },
  {
    id: 5,
    nickname: 'Eric',
    rating: 5,
    content:
      '口语模考节奏很像真实考试，从开场到 Part 3 追问都很贴合。考官反馈具体可执行，告诉我哪里逻辑断、哪里发音拖分，练了几轮开口不再慌，考场上也能稳住语速。',
    courseName: '雅思口语冲刺',
    avatar: '/students/student-04.jpg',
  },
  {
    id: 6,
    nickname: '林同学',
    rating: 5,
    content:
      'AI 批改指出了我写作逻辑断层和论证单薄的问题，不是只改语法。按建议改完结构后，分数稳定上来了，大作文也敢下笔了。再配合老师精讲课，进步看得见。',
    courseName: '雅思写作精讲',
    avatar: '/students/student-06.jpg',
  },
  {
    id: 7,
    nickname: 'Sophie',
    rating: 5,
    content:
      '从选科规划到刷题节奏都很清晰，每周任务拆得很细，家长也能看懂进度。省心很多，孩子备考焦虑明显少了。遇到瓶颈时顾问和老师会一起调整计划，不是放养式学习。',
    courseName: 'A-Level 全科规划',
    avatar: '/students/student-07.jpg',
  },
  {
    id: 8,
    nickname: 'Kevin',
    rating: 5,
    content:
      '机经更新及时，考前两周重点非常明确。听力 Part 3 终于稳住了，阅读定位也更有方法。教研把高频场景和陷阱题都标出来，冲刺阶段不会再乱抓重点。',
    courseName: '机经预测',
    avatar: '/students/student-08.jpg',
  },
];
