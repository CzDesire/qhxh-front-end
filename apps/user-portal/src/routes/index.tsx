import { Suspense, useMemo } from 'react';
import { Navigate, createBrowserRouter, RouterProvider, useParams } from 'react-router-dom';
import { ProtectedRoute, RouteErrorFallback, lazyWithRetry } from '@qhxh/auth';
import { Thinking } from '@qhxh/ui';
import { AuthLayout } from '../layouts/AuthLayout';
import { LandingLayout } from '../layouts/LandingLayout';
import { MainLayout } from '../layouts/MainLayout';

const LoginPage = lazyWithRetry(() => import('../pages/LoginPage'));
const WechatCallbackPage = lazyWithRetry(() => import('../pages/WechatCallbackPage'));
const RegisterPage = lazyWithRetry(() => import('../pages/RegisterPage'));
const MembershipPage = lazyWithRetry(() => import('../pages/membership/MembershipPage'));
const HomePage = lazyWithRetry(() => import('../pages/home/HomePage'));
const TechHero1Page = lazyWithRetry(() => import('../pages/hero/TechHero1Page'));

// 雅思模块
const ToolsPage = lazyWithRetry(() => import('../pages/ielts/ToolsPage'));
const PracticeListPage = lazyWithRetry(() => import('../pages/ielts/PracticeListPage'));
const SetPracticePage = lazyWithRetry(() => import('../pages/ielts/SetPracticePage'));
const ExamRoomPage = lazyWithRetry(() => import('../pages/ielts/ExamRoomPage'));
const ExamRecordsPage = lazyWithRetry(() => import('../pages/ielts/ExamRecordsPage'));
const ExamReportPage = lazyWithRetry(() => import('../pages/ielts/ExamReportPage'));
const ExamPortraitPage = lazyWithRetry(() => import('../pages/ielts/ExamPortraitPage'));
const PracticeReportPage = lazyWithRetry(() => import('../pages/ielts/PracticeReportPage'));
const JijingListPage = lazyWithRetry(() => import('../pages/ielts/JijingListPage'));
const JijingDetailPage = lazyWithRetry(() => import('../pages/ielts/JijingDetailPage'));
const VocabularyHomePage = lazyWithRetry(() => import('../pages/ielts/VocabularyHomePage'));
const VocabularyLearnPage = lazyWithRetry(() => import('../pages/ielts/VocabularyLearnPage'));
const VocabularyStatsPage = lazyWithRetry(() => import('../pages/ielts/VocabularyStatsPage'));
const AIPracticePage = lazyWithRetry(() => import('../pages/ielts/AIPracticePage'));
const AIPracticeHistoryPage = lazyWithRetry(() => import('../pages/ielts/AIPracticeHistoryPage'));
const AIReviewPage = lazyWithRetry(() => import('../pages/ielts/AIReviewPage'));
const WrongQuestionsPage = lazyWithRetry(() => import('../pages/ielts/WrongQuestionsPage'));
const WrongQuestionRetryPage = lazyWithRetry(() => import('../pages/ielts/WrongQuestionRetryPage'));
const LearningReportPage = lazyWithRetry(() => import('../pages/ielts/LearningReportPage'));
// 口语实时 AI（WP6：首页 / 考场 / 单科报告 / 历史）
const SpeakingHomePage = lazyWithRetry(() => import('../pages/ielts/SpeakingHomePage'));
const SpeakingHistoryPage = lazyWithRetry(() => import('../pages/ielts/SpeakingHistoryPage'));
const SpeakingReportPage = lazyWithRetry(() => import('../pages/ielts/SpeakingReportPage'));
const LiveSpeakingRoomPage = lazyWithRetry(() => import('../pages/ielts/LiveSpeakingRoomPage'));
const SpeakingLegacyRoute = lazyWithRetry(
  () => import('../features/ielts/speaking-live/SpeakingLegacyRoute'),
);

// 兼容旧词汇路由
const VocabularyBookListPage = lazyWithRetry(() => import('../pages/vocabulary/WordBookListPage'));
const VocabularyStudyPage = lazyWithRetry(() => import('../pages/vocabulary/StudyPage'));
const VocabularyReviewPage = lazyWithRetry(() => import('../pages/vocabulary/ReviewPage'));

const AlevelPage = lazyWithRetry(() => import('../pages/alevel/AlevelPage'));
const AlevelPracticeListPage = lazyWithRetry(() => import('../pages/alevel/PracticeListPage'));
const AlevelPracticePage = lazyWithRetry(() => import('../pages/alevel/PracticePage'));
const AlevelPaperTaskPage = lazyWithRetry(() => import('../pages/alevel/PaperTaskPage'));
const AlevelPaperTaskReviewPage = lazyWithRetry(
  () => import('../pages/alevel/PaperTaskReviewPage'),
);
const AlevelPhotoUploadPage = lazyWithRetry(() => import('../pages/alevel/PhotoUploadPage'));
const AlevelPhotoResultPage = lazyWithRetry(() => import('../pages/alevel/PhotoResultPage'));
const AlevelReportsPage = lazyWithRetry(() => import('../pages/alevel/ReportsPage'));
const AlevelReportPage = lazyWithRetry(() => import('../pages/alevel/ReportPage'));
const AlevelKnowledgePointsPage = lazyWithRetry(
  () => import('../pages/alevel/KnowledgePointsPage'),
);
const AlevelWrongQuestionsPage = lazyWithRetry(() => import('../pages/alevel/WrongQuestionsPage'));
const AlevelWrongQuestionReviewPage = lazyWithRetry(
  () => import('../pages/alevel/WrongQuestionReviewPage'),
);
const CoursesPage = lazyWithRetry(() => import('../pages/courses/CoursesPage'));
const RecordedCoursePage = lazyWithRetry(() => import('../pages/courses/RecordedCoursePage'));
const MaterialsPage = lazyWithRetry(() => import('../pages/materials/MaterialsPage'));
const MaterialPreviewPage = lazyWithRetry(() => import('../pages/materials/MaterialPreviewPage'));
const ProfilePage = lazyWithRetry(() => import('../pages/profile/ProfilePage'));
const ProfileInfoPage = lazyWithRetry(() => import('../pages/profile/InfoPage'));
const ProfileSecurityPage = lazyWithRetry(() => import('../pages/profile/SecurityPage'));
const ProfileWrongQuestionsPage = lazyWithRetry(
  () => import('../pages/profile/WrongQuestionsPage'),
);
const SprintListPage = lazyWithRetry(() => import('../pages/sprint/SprintListPage'));
const SprintCreatePage = lazyWithRetry(() => import('../pages/sprint/SprintCreatePage'));
const SprintDetailPage = lazyWithRetry(() => import('../pages/sprint/SprintDetailPage'));
const ClassroomLayout = lazyWithRetry(() => import('../features/classroom/ClassroomLayout'));
const ClassroomSchedulePage = lazyWithRetry(() => import('../pages/classroom/SchedulePage'));
const LessonPlanListPage = lazyWithRetry(() => import('../pages/classroom/LessonPlanListPage'));
const ClassMaterialListPage = lazyWithRetry(() => import('../pages/classroom/MaterialListPage'));
const ClassroomResourceDetailPage = lazyWithRetry(
  () => import('../pages/classroom/ResourceDetailPage'),
);
const ClassroomHomeworkListPage = lazyWithRetry(
  () => import('../pages/classroom/HomeworkListPage'),
);
const ClassroomHomeworkDetailPage = lazyWithRetry(
  () => import('../pages/classroom/HomeworkDetailPage'),
);

function PracticeSkillRedirect() {
  const { setId = '' } = useParams();
  return <Navigate to={'/ielts/practice/' + setId} replace />;
}

/** 旧口语入场页：统一回到口语首页，并带上套题深链（§5.1）。 */
function SpeakingSetupRedirect() {
  const { setId = '' } = useParams();
  return <Navigate to={'/ielts/speaking?setId=' + setId} replace />;
}

function Lazy({ children }: { children: React.ReactNode }) {
  // 路由懒加载只是在拉 JS chunk，不是 AI 推理——文案用「加载中」
  return <Suspense fallback={<Thinking variant="page" label="加载中…" />}>{children}</Suspense>;
}

export function AppRouter() {
  const router = useMemo(
    () =>
      createBrowserRouter([
        {
          errorElement: <RouteErrorFallback />,
          children: [
            {
              path: '/login',
              element: (
                <AuthLayout>
                  <Lazy>
                    <LoginPage />
                  </Lazy>
                </AuthLayout>
              ),
            },
            {
              path: '/login/wechat/callback',
              element: (
                <AuthLayout>
                  <Lazy>
                    <WechatCallbackPage />
                  </Lazy>
                </AuthLayout>
              ),
            },
            {
              path: '/register',
              element: (
                <AuthLayout>
                  <Lazy>
                    <RegisterPage />
                  </Lazy>
                </AuthLayout>
              ),
            },
            {
              element: <LandingLayout />,
              children: [
                {
                  path: '/',
                  element: (
                    <Lazy>
                      <HomePage />
                    </Lazy>
                  ),
                },
                {
                  path: '/hero',
                  element: (
                    <Lazy>
                      <TechHero1Page />
                    </Lazy>
                  ),
                },
              ],
            },
            {
              element: <ProtectedRoute />,
              children: [
                {
                  path: '/ielts/exam/speaking/setup/:setId',
                  element: <SpeakingSetupRedirect />,
                },
                {
                  path: '/ielts/exam/:attemptId',
                  element: (
                    <Lazy>
                      <ExamRoomPage />
                    </Lazy>
                  ),
                },
                {
                  path: '/ielts/exam/:attemptId/speaking',
                  element: (
                    <Lazy>
                      <SpeakingLegacyRoute />
                    </Lazy>
                  ),
                },
              ],
            },
            {
              element: <MainLayout />,
              children: [
                // —— 雅思：公开浏览 ——
                {
                  path: '/ielts',
                  element: <Navigate to="/ielts/practice" replace />,
                },
                // —— 备考工具箱（与真题库平行） ——
                {
                  path: '/tools',
                  element: (
                    <Lazy>
                      <ToolsPage />
                    </Lazy>
                  ),
                },
                // 兼容旧路径：/ielts/tools → /tools
                {
                  path: '/ielts/tools',
                  element: <Navigate to="/tools" replace />,
                },
                {
                  path: '/ielts/practice',
                  element: (
                    <Lazy>
                      <PracticeListPage />
                    </Lazy>
                  ),
                },
                {
                  path: '/ielts/practice/:setId',
                  element: (
                    <Lazy>
                      <SetPracticePage />
                    </Lazy>
                  ),
                },
                {
                  path: '/ielts/practice/:setId/listening',
                  element: <PracticeSkillRedirect />,
                },
                {
                  path: '/ielts/practice/:setId/reading',
                  element: <PracticeSkillRedirect />,
                },
                {
                  path: '/ielts/practice/:setId/writing',
                  element: <PracticeSkillRedirect />,
                },
                {
                  path: '/ielts/practice/:setId/speaking',
                  element: <PracticeSkillRedirect />,
                },
                {
                  path: '/ielts/jijing',
                  element: (
                    <Lazy>
                      <JijingListPage />
                    </Lazy>
                  ),
                },
                {
                  path: '/ielts/jijing/folder/:folderId',
                  element: (
                    <Lazy>
                      <JijingListPage />
                    </Lazy>
                  ),
                },
                {
                  path: '/ielts/jijing/preview/:id',
                  element: (
                    <Lazy>
                      <JijingDetailPage />
                    </Lazy>
                  ),
                },
                {
                  path: '/ielts/jijing/:jijingId',
                  element: (
                    <Lazy>
                      <JijingDetailPage />
                    </Lazy>
                  ),
                },
                {
                  path: '/ielts/vocabulary',
                  element: (
                    <Lazy>
                      <VocabularyHomePage />
                    </Lazy>
                  ),
                },
                // 兼容旧路径
                {
                  path: '/ielts/papers/:module',
                  element: (
                    <Lazy>
                      <PracticeListPage />
                    </Lazy>
                  ),
                },
                {
                  path: '/vocabulary',
                  element: (
                    <Lazy>
                      <VocabularyBookListPage />
                    </Lazy>
                  ),
                },
                {
                  path: '/alevel',
                  element: (
                    <Lazy>
                      <AlevelPage />
                    </Lazy>
                  ),
                },
                {
                  path: '/alevel/practice',
                  element: (
                    <Lazy>
                      <AlevelPracticeListPage />
                    </Lazy>
                  ),
                },
                {
                  path: '/alevel/knowledge-points',
                  element: (
                    <Lazy>
                      <AlevelKnowledgePointsPage />
                    </Lazy>
                  ),
                },
                {
                  path: '/courses',
                  element: (
                    <Lazy>
                      <CoursesPage />
                    </Lazy>
                  ),
                },
                {
                  path: '/courses/recorded/:id',
                  element: (
                    <Lazy>
                      <RecordedCoursePage />
                    </Lazy>
                  ),
                },
                {
                  path: '/materials',
                  element: (
                    <Lazy>
                      <MaterialsPage />
                    </Lazy>
                  ),
                },
                {
                  path: '/materials/:id',
                  element: (
                    <Lazy>
                      <MaterialPreviewPage />
                    </Lazy>
                  ),
                },
                {
                  path: '/membership',
                  element: (
                    <Lazy>
                      <MembershipPage />
                    </Lazy>
                  ),
                },
                {
                  path: '/score-board',
                  element: <Navigate to="/" replace />,
                },
                // —— 需登录 ——
                {
                  element: <ProtectedRoute />,
                  children: [
                    {
                      path: '/ielts/records',
                      element: (
                        <Lazy>
                          <ExamRecordsPage />
                        </Lazy>
                      ),
                    },
                    {
                      path: '/ielts/portrait',
                      element: (
                        <Lazy>
                          <ExamPortraitPage />
                        </Lazy>
                      ),
                    },
                    {
                      path: '/ielts/records/:attemptId',
                      element: (
                        <Lazy>
                          <ExamReportPage />
                        </Lazy>
                      ),
                    },
                    // —— 口语实时 AI：首页 / 考场 / 单科报告 / 历史 ——
                    {
                      path: '/ielts/speaking',
                      element: (
                        <Lazy>
                          <SpeakingHomePage />
                        </Lazy>
                      ),
                    },
                    {
                      path: '/ielts/speaking/room/:attemptId',
                      element: (
                        <Lazy>
                          <LiveSpeakingRoomPage />
                        </Lazy>
                      ),
                    },
                    {
                      path: '/ielts/speaking/report/:attemptId',
                      element: (
                        <Lazy>
                          <SpeakingReportPage />
                        </Lazy>
                      ),
                    },
                    {
                      path: '/ielts/speaking/history',
                      element: (
                        <Lazy>
                          <SpeakingHistoryPage />
                        </Lazy>
                      ),
                    },
                    {
                      path: '/ielts/practice/report/:recordId',
                      element: (
                        <Lazy>
                          <PracticeReportPage />
                        </Lazy>
                      ),
                    },
                    // 兼容旧报告路径
                    {
                      path: '/ielts/report/:recordId',
                      element: (
                        <Lazy>
                          <PracticeReportPage />
                        </Lazy>
                      ),
                    },
                    {
                      path: '/ielts/vocabulary/learn',
                      element: (
                        <Lazy>
                          <VocabularyLearnPage />
                        </Lazy>
                      ),
                    },
                    {
                      path: '/ielts/vocabulary/stats',
                      element: (
                        <Lazy>
                          <VocabularyStatsPage />
                        </Lazy>
                      ),
                    },
                    {
                      path: '/ielts/ai-practice',
                      element: (
                        <Lazy>
                          <AIPracticePage />
                        </Lazy>
                      ),
                    },
                    {
                      path: '/ielts/ai-practice/history',
                      element: (
                        <Lazy>
                          <AIPracticeHistoryPage />
                        </Lazy>
                      ),
                    },
                    {
                      path: '/ielts/ai-review',
                      element: (
                        <Lazy>
                          <AIReviewPage />
                        </Lazy>
                      ),
                    },
                    {
                      path: '/ielts/wrong-questions',
                      element: (
                        <Lazy>
                          <WrongQuestionsPage />
                        </Lazy>
                      ),
                    },
                    {
                      path: '/ielts/wrong-questions/:wqId',
                      element: (
                        <Lazy>
                          <WrongQuestionRetryPage />
                        </Lazy>
                      ),
                    },
                    {
                      path: '/ielts/report',
                      element: (
                        <Lazy>
                          <LearningReportPage />
                        </Lazy>
                      ),
                    },
                    {
                      path: '/vocabulary/study/:bookId',
                      element: (
                        <Lazy>
                          <VocabularyStudyPage />
                        </Lazy>
                      ),
                    },
                    {
                      path: '/vocabulary/review',
                      element: (
                        <Lazy>
                          <VocabularyReviewPage />
                        </Lazy>
                      ),
                    },
                    {
                      path: '/alevel/practice/:paperId/task',
                      element: (
                        <Lazy>
                          <AlevelPaperTaskPage />
                        </Lazy>
                      ),
                    },
                    {
                      path: '/alevel/practice/task/:practiceId/review',
                      element: (
                        <Lazy>
                          <AlevelPaperTaskReviewPage />
                        </Lazy>
                      ),
                    },
                    {
                      path: '/alevel/practice/:paperId',
                      element: (
                        <Lazy>
                          <AlevelPracticePage />
                        </Lazy>
                      ),
                    },
                    {
                      path: '/alevel/photo-upload',
                      element: (
                        <Lazy>
                          <AlevelPhotoUploadPage />
                        </Lazy>
                      ),
                    },
                    {
                      path: '/alevel/photo-upload/result/:id',
                      element: (
                        <Lazy>
                          <AlevelPhotoResultPage />
                        </Lazy>
                      ),
                    },
                    {
                      path: '/alevel/reports',
                      element: (
                        <Lazy>
                          <AlevelReportsPage />
                        </Lazy>
                      ),
                    },
                    {
                      path: '/alevel/report/:recordId',
                      element: (
                        <Lazy>
                          <AlevelReportPage />
                        </Lazy>
                      ),
                    },
                    {
                      path: '/alevel/wrong-questions',
                      element: (
                        <Lazy>
                          <AlevelWrongQuestionsPage />
                        </Lazy>
                      ),
                    },
                    {
                      path: '/alevel/wrong-questions/:wqId',
                      element: (
                        <Lazy>
                          <AlevelWrongQuestionReviewPage />
                        </Lazy>
                      ),
                    },
                    {
                      path: '/classroom',
                      element: (
                        <Lazy>
                          <ClassroomLayout />
                        </Lazy>
                      ),
                      children: [
                        { index: true, element: <Navigate to="/classroom/schedule" replace /> },
                        {
                          path: 'schedule',
                          element: (
                            <Lazy>
                              <ClassroomSchedulePage />
                            </Lazy>
                          ),
                        },
                        {
                          path: 'lesson-plans',
                          element: (
                            <Lazy>
                              <LessonPlanListPage />
                            </Lazy>
                          ),
                        },
                        {
                          path: 'lesson-plans/:id',
                          element: (
                            <Lazy>
                              <ClassroomResourceDetailPage />
                            </Lazy>
                          ),
                        },
                        {
                          path: 'materials',
                          element: (
                            <Lazy>
                              <ClassMaterialListPage />
                            </Lazy>
                          ),
                        },
                        {
                          path: 'materials/:id',
                          element: (
                            <Lazy>
                              <ClassroomResourceDetailPage />
                            </Lazy>
                          ),
                        },
                        {
                          path: 'homework',
                          element: (
                            <Lazy>
                              <ClassroomHomeworkListPage />
                            </Lazy>
                          ),
                        },
                        {
                          path: 'homework/:id',
                          element: (
                            <Lazy>
                              <ClassroomHomeworkDetailPage />
                            </Lazy>
                          ),
                        },
                      ],
                    },
                    {
                      path: '/sprint',
                      element: (
                        <Lazy>
                          <SprintListPage />
                        </Lazy>
                      ),
                    },
                    {
                      path: '/sprint/new',
                      element: (
                        <Lazy>
                          <SprintCreatePage />
                        </Lazy>
                      ),
                    },
                    {
                      path: '/sprint/:id',
                      element: (
                        <Lazy>
                          <SprintDetailPage />
                        </Lazy>
                      ),
                    },
                    {
                      path: '/profile',
                      element: (
                        <Lazy>
                          <ProfilePage />
                        </Lazy>
                      ),
                      children: [
                        {
                          index: true,
                          element: <Navigate to="/profile/info" replace />,
                        },
                        {
                          path: 'info',
                          element: (
                            <Lazy>
                              <ProfileInfoPage />
                            </Lazy>
                          ),
                        },
                        {
                          path: 'security',
                          element: (
                            <Lazy>
                              <ProfileSecurityPage />
                            </Lazy>
                          ),
                        },
                        {
                          path: 'wrong-questions',
                          element: (
                            <Lazy>
                              <ProfileWrongQuestionsPage />
                            </Lazy>
                          ),
                        },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
      ]),
    [],
  );

  return <RouterProvider router={router} />;
}
