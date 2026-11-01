import { asset } from './media';

export const ACHIEVEMENTS = [
  { value: '98%', label: '雅思 7+ 达成', wreath: `${import.meta.env.BASE_URL}logos/wreath-1.svg` },
  { value: '200+', label: '牛津剑桥录取', wreath: `${import.meta.env.BASE_URL}logos/wreath-2.svg` },
  { value: '86%', label: 'A-Level A* 率', wreath: `${import.meta.env.BASE_URL}logos/wreath-3.svg` },
  { value: '12年', label: '深耕英国留学', wreath: `${import.meta.env.BASE_URL}logos/wreath-4.svg` },
  {
    value: '5000+',
    label: '学员圆梦英伦',
    wreath: `${import.meta.env.BASE_URL}logos/wreath-5.svg`,
  },
  {
    value: '1.5',
    label: '平均提分（分）',
    wreath: `${import.meta.env.BASE_URL}logos/wreath-6.svg`,
  },
  { value: '40+', label: '全科名师团队', wreath: `${import.meta.env.BASE_URL}logos/wreath-7.svg` },
  { value: '100%', label: '名校申请陪伴', wreath: `${import.meta.env.BASE_URL}logos/wreath-8.svg` },
] as const;

export const PROJECTS = [
  {
    slug: 'lin-anran',
    name: '林安然',
    blurb: '剑桥语言学硕士，十年雅思口语一线教学。学员口语平均提分 1.5，多人斩获 8.0。',
    tags: ['雅思口语', '剑桥硕士'],
    image: asset('teacher-lin.jpg'),
  },
  {
    slug: 'zhou-qiming',
    name: '周启明',
    blurb: '牛津数学系毕业，主讲 A-Level 数学与进阶数学。近三年 A* 率保持 85% 以上。',
    tags: ['A-Level 数学', '牛津毕业'],
    image: asset('teacher-zhou.jpg'),
  },
  {
    slug: 'su-wanqing',
    name: '苏晚晴',
    blurb: 'UCL 比较文学背景，精讲 A-Level 英语文学。以文本细读带学生走进牛剑面试。',
    tags: ['英语文学', '牛剑面试'],
    image: asset('teacher-su.jpg'),
  },
  {
    slug: 'chen-yuheng',
    name: '陈予衡',
    blurb: '前雅思考官团队成员，专攻写作 Task 2。帮助数百名理科生突破 6.5 写作瓶颈。',
    tags: ['雅思写作', '考官团队'],
    image: asset('teacher-chen.jpg'),
  },
  {
    slug: 'jiang-qinghe',
    name: '江清禾',
    blurb: '帝国理工物理博士，专攻 A-Level 物理，把实验思维拆成得分路径。',
    tags: ['A-Level 物理', '帝国理工'],
    image: asset('teacher-jiang.jpg'),
  },
  {
    slug: 'gu-xingye',
    name: '顾星野',
    blurb: '剑桥毕业，深耕牛剑面试与个人陈述。近五年辅导 40+ 学员拿到 Oxbridge offer。',
    tags: ['牛剑面试', '文书辅导'],
    image: asset('teacher-gu.jpg'),
  },
] as const;

export const SERVICES = [
  {
    num: '01',
    name: '零门槛打开\n高效备考',
    body: '免费精品直播，名师在线互动，随时回看复习，为零基础学员打开大门。',
    tags: ['免费直播', '名师互动', '课程回放'],
    image: asset('service-brand.png'),
  },
  {
    num: '02',
    name: '听说读写，\n提分有迹可循',
    body: '历年真题覆盖全科，智能练习即时反馈，精准定位薄弱环节。',
    tags: ['真题全科', '智能练习', '薄弱诊断'],
    image: asset('service-growth.png'),
  },
  {
    num: '03',
    name: 'AI 批改，\n错题自动归类',
    body: '全科题库搭配智能批改，帮助理科生构建完整解题思维。',
    tags: ['AI 批改', '错题本', '解题思维'],
    image: asset('service-social.png'),
  },
  {
    num: '04',
    name: '体系化路径，\n节奏由你掌控',
    body: '按进度自由学习，支持倍速播放与知识点标记，让学习节奏完全由你决定。',
    tags: ['自由进度', '倍速学习', '知识点标记'],
    image: asset('service-product.png'),
  },
  {
    num: '05',
    name: '牛剑导师，\n申请一路护航',
    body: '牛津剑桥毕业导师坐镇，模拟面试、个人陈述与选校规划，把申请从合格推进到录取。',
    tags: ['牛剑面试', '文书打磨', '选校规划'],
    image: asset('service-web.png'),
  },
] as const;

export const STEPS = [
  {
    title: 'Discovery',
    body: 'We begin by understanding your business, audience, goals, and challenges to uncover insights that shape a strong digital foundation.',
    image: asset('process-discovery.png'),
  },
  {
    title: 'Strategy',
    body: 'We define brand positioning, digital direction, and user experience structure to ensure every design decision aligns with your long-term growth.',
    image: asset('process-strategy.png'),
  },
  {
    title: 'Design',
    body: 'Our team crafts branding, UI/UX, and visual systems that transform complex ideas into clear, engaging digital experiences.',
    image: asset('process-design.png'),
  },
] as const;

export const PLANS = [
  {
    id: 'launch',
    name: 'Launch Plan',
    body: 'Perfect for startups and new businesses ready to establish their brand and digital presence from scratch.',
    features: [
      'Brand Identity Basics',
      'Website Design & Development',
      'UI/UX Interface Design',
      'SEO Foundation Setup',
      'Social Media Starter Kit',
    ],
    price: '$6,000',
    unit: '/ Project',
    cta: 'Inquire for Launch Plan',
    featured: false,
  },
  {
    id: 'growth',
    name: 'Growth Plan',
    body: 'Ideal for growing brands ready to scale their digital experience with advanced strategy and design.',
    features: [
      'Digital-First Branding System',
      'Strategic Website Experience',
      'Advanced UI/UX Optimization',
      'Brand Strategy Development',
      'Social Media Design System',
    ],
    price: '$12,000',
    unit: '/ Project',
    cta: 'Inquire for Growth Plan',
    featured: false,
  },
  {
    id: 'scale',
    name: 'Scale Plan',
    body: 'Built for ambitious companies needing an ongoing creative partner across brand, product, and marketing.',
    features: [
      'Brand Strategy & Identity',
      'Custom Website Development',
      'End-to-End Product UI/UX',
      'Digital Marketing Campaigns',
      'Ongoing Creative Partnership',
    ],
    price: '$5,000',
    unit: '/ month',
    cta: 'Inquire for Scale Plan',
    featured: true,
  },
] as const;

export const VOICES = [
  {
    quote: '口语涨到 8.0，终于敢开口了。',
    name: '林予安',
    role: '上海交大 · 剑桥语言学硕士',
    image: asset('voice-lin.jpg'),
  },
  {
    quote: '写作卡在 6.5 一整年，跟着拆题才真正破局。',
    name: '吴知夏',
    role: '深圳中学 · UCL 比较文学',
    image: asset('voice-wu.jpg'),
  },
  {
    quote: '数学从 B 冲到 A*，思路终于理清了。',
    name: '赵景行',
    role: '杭州学军中学 · 牛津数学系',
    image: asset('voice-zhao.jpg'),
  },
] as const;

export const STATS = [
  { value: 200, suffix: '+', label: '牛津剑桥录取' },
  { value: 98, suffix: '%', label: '雅思 7+ 达成' },
  { value: 12, suffix: '年', label: '深耕英国留学' },
] as const;

export const ARTICLES = [
  {
    date: 'June 17, 2026',
    title: 'Why Great UI/UX Starts with Strategy',
    blurb:
      'Discover how strategic thinking shapes intuitive product experiences and meaningful user journeys.',
    tag: 'Design',
    image: asset('article-design.png'),
  },
  {
    date: 'June 2, 2026',
    title: 'Designing Brands for the Digital-First Era',
    blurb:
      'How modern brands adapt identity systems for digital platforms and evolving user behavior.',
    tag: 'Branding',
    image: asset('article-branding.png'),
  },
  {
    date: 'June 2, 2026',
    title: 'Building Websites That Convert and Scale',
    blurb:
      'Key principles behind high-performing websites designed for growth, performance and user clarity.',
    tag: 'Development',
    image: asset('article-dev.png'),
  },
] as const;

export const FAQS = [
  {
    q: '你们主要提供哪些留学咨询服务？',
    a: '我们覆盖英国本科与硕士申请全流程：选校定位、背景提升、文书打磨、面试辅导，以及雅思 / A-Level 备考。也可以按你的阶段单独预约顾问，先把方向谈清楚。',
  },
  {
    q: '申请英国院校一般要提前多久开始准备？',
    a: '本科建议提前 12–18 个月启动，硕士通常提前 8–12 个月。牛剑、帝国理工、LSE 等竞争更激烈的方向，越早规划越从容——尤其是语言成绩与实习、科研背景。',
  },
  {
    q: '雅思基础一般，多久能达到录取要求？',
    a: '因人而异。多数学员从 5.5 冲 6.5 需要 8–12 周系统训练；冲 7.0 以上则看口语与写作短板。首次咨询我们会根据模考成绩给出可执行的提分节奏。',
  },
  {
    q: '是否提供牛津、剑桥等 G5 的面试和文书辅导？',
    a: '提供。牛剑毕业导师会带模拟面试、个人陈述与推荐信策略，把申请从材料合格推进到面试可讲、故事成立。',
  },
  {
    q: '可以只报语言课或只做申请，不走全程吗？',
    a: '可以。课程、文书、选校规划、面试都支持按模块预约。想先摸清方向，也可以先约一次在线咨询，再决定怎么拆服务。',
  },
  {
    q: '在线咨询怎么预约？需要准备什么材料？',
    a: '点击页面底部「预约咨询」，扫码添加顾问微信即可。加上后发一下年级、目标专业和目前成绩，顾问会在 1 个工作日内回复你；首次沟通约 30 分钟，无需准备复杂材料。',
  },
] as const;

export const SOCIALS = [
  { label: 'X (Twitter)', href: 'https://x.com/madebykota' },
  { label: 'Linkedin', href: 'https://www.linkedin.com/' },
  { label: 'Behance', href: 'http://behance.net/' },
  { label: 'Dribbble', href: 'https://dribbble.com/' },
] as const;
