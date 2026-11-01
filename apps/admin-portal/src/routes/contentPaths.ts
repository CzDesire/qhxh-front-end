/** 管理端内容路由：按用户端导航域分组。旧 /content/* 在 router 里重定向到这里。 */

function withQuery(path: string, query?: Record<string, string>) {
  if (!query) return path;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value) params.set(key, value);
  }
  const qs = params.toString();
  return qs ? `${path}?${qs}` : path;
}

export const contentPaths = {
  homeHero: '/content/home/hero',
  homeHeroNew: '/content/home/hero/new',
  homeHeroEdit: (id: string | number) => `/content/home/hero/${id}/edit`,
  homeConsult: '/content/home/consult',

  courses: '/content/courses',
  coursesAt: (collection?: string | number | null) =>
    withQuery(
      '/content/courses',
      collection != null && String(collection) !== ''
        ? { collection: String(collection) }
        : undefined,
    ),

  courseVideos: '/content/courses',
  courseVideosNew: '/content/courses/videos/new',
  courseVideosNewAt: (collection?: string | number | null) =>
    withQuery(
      '/content/courses/videos/new',
      collection != null && String(collection) !== ''
        ? { collection: String(collection) }
        : undefined,
    ),
  courseVideosEdit: (id: string | number) => `/content/courses/videos/${id}/edit`,
  courseVideosEditAt: (id: string | number, collection?: string | number | null) =>
    withQuery(
      `/content/courses/videos/${id}/edit`,
      collection != null && String(collection) !== ''
        ? { collection: String(collection) }
        : undefined,
    ),

  collections: '/content/courses',
  collectionsNew: '/content/courses/collections/new',
  collectionsEdit: (id: string | number) => `/content/courses/collections/${id}/edit`,

  materials: '/content/courses/materials',
  materialsNew: '/content/courses/materials/new',
  materialsEdit: (id: string | number) => `/content/courses/materials/${id}/edit`,

  ieltsSets: '/content/ielts/sets',
  ieltsBank: (bank: string) => `/content/ielts/sets/${bank}`,
  ieltsBankNew: (bank: string) => `/content/ielts/sets/${bank}/new`,
  ieltsSetsNew: '/content/ielts/sets/set/new',
  ieltsSet: (id: string | number, bank = 'set') => `/content/ielts/sets/${bank}/${id}`,

  alevelPapers: '/content/alevel/papers',
  alevelPapersAt: (subject?: string | null) =>
    withQuery('/content/alevel/papers', subject ? { subject } : undefined),
  alevelPapersNew: '/content/alevel/papers/new',
  alevelPapersNewAt: (subject?: string | null) =>
    withQuery('/content/alevel/papers/new', subject ? { subject } : undefined),
  alevelBatchImport: '/content/alevel/papers/batch-import',
  alevelBatchImportAt: (subject?: string | null) =>
    withQuery('/content/alevel/papers/batch-import', subject ? { subject } : undefined),
  alevelPaper: (id: string | number) => `/content/alevel/papers/${id}`,
  alevelPaperQuestions: (id: string | number) => `/content/alevel/papers/${id}/questions`,
  alevelSubjects: '/content/alevel/subjects',
  alevelKnowledge: '/content/alevel/knowledge',

  toolsJijing: '/content/tools/jijing',
  toolsWordBooks: '/content/tools/word-books',
  toolsWordBooksNew: '/content/tools/word-books/new',
  toolsWordBook: (id: string | number) => `/content/tools/word-books/${id}`,
  toolsAiTopics: '/content/tools/ai-topics',
} as const;
