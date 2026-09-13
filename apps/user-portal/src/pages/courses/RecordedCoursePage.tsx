import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Clock, Lock, User } from 'lucide-react';
import { useAuthStore } from '@qhxh/auth';
import { Thinking, VideoPlayer } from '@qhxh/ui';
import {
  COURSE_CONTENT_FORM_LABEL,
  COURSE_EXAM_TYPE_LABEL,
  type CourseContentForm,
  type CourseExamType,
} from '@qhxh/types';
import {
  fetchCourseCollection,
  fetchCourseDetail,
  fetchCourseVideo,
  fetchPlaybackProgress,
  savePlaybackProgress,
  type CourseApiItem,
  type CourseVideoResponse,
} from '../../features/courses/api';
import { EpisodeSidebar } from '../../features/courses/components/EpisodeSidebar';
import { formatDuration } from '../../features/courses/hooks/useCourseCatalog';
import type { CourseCollectionDetail, CourseCollectionEpisode } from '../../features/courses/types';
import { BusinessError, UnauthorizedError } from '@qhxh/api';
import '../../features/courses/courses.css';

export default function RecordedCoursePage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = useAuthStore((s) => s.accessToken);
  const hydrated = useAuthStore((s) => s.hydrated);

  const [course, setCourse] = useState<CourseApiItem | null>(null);
  const [video, setVideo] = useState<CourseVideoResponse | null>(null);
  const [initialTime, setInitialTime] = useState(0);
  const [loading, setLoading] = useState(true);
  const [videoLoading, setVideoLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [trialEnded, setTrialEnded] = useState(false);
  const [started, setStarted] = useState(false);
  const [collection, setCollection] = useState<CourseCollectionDetail | null>(null);

  const lastSaved = useRef(0);
  const latestTime = useRef(0);
  const autoPlayNext = useRef(false);

  const requestedCollectionId = searchParams.get('collection');

  const resolvedCollectionId = useMemo(() => {
    if (requestedCollectionId && Number(requestedCollectionId) > 0) {
      return Number(requestedCollectionId);
    }
    const pubs = course?.collections ?? [];
    if (pubs.length === 1) return pubs[0].id;
    if (pubs.length > 1) return pubs[0].id;
    return null;
  }, [requestedCollectionId, course]);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    setStarted(false);
    setVideo(null);
    setTrialEnded(false);
    fetchCourseDetail(id)
      .then((c) => {
        if (!cancelled) setCourse(c);
      })
      .catch(() => {
        if (!cancelled) setError('课程加载失败');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  useEffect(() => {
    if (!resolvedCollectionId) {
      setCollection(null);
      return;
    }
    let cancelled = false;
    fetchCourseCollection(resolvedCollectionId)
      .then((c) => {
        if (!cancelled) setCollection(c);
      })
      .catch(() => {
        if (!cancelled) setCollection(null);
      });
    return () => {
      cancelled = true;
    };
  }, [resolvedCollectionId]);

  const loadVideo = useCallback(async () => {
    if (!id) return;
    if (!token) {
      navigate(`/login?return_url=${encodeURIComponent(`/courses/recorded/${id}`)}`);
      return;
    }
    setVideoLoading(true);
    setError(null);
    setTrialEnded(false);
    try {
      const [v, progress] = await Promise.all([
        fetchCourseVideo(id),
        fetchPlaybackProgress(id).catch(() => ({
          courseId: Number(id),
          progressSeconds: 0,
          completed: false,
        })),
      ]);
      setVideo(v);
      const start = progress.completed ? 0 : progress.progressSeconds || 0;
      setInitialTime(start);
      latestTime.current = start;
      lastSaved.current = Date.now();
      setStarted(true);
    } catch (e) {
      if (e instanceof UnauthorizedError) {
        navigate(`/login?return_url=${encodeURIComponent(`/courses/recorded/${id}`)}`);
        return;
      }
      const msg =
        e instanceof BusinessError ? e.message : e instanceof Error ? e.message : '获取视频失败';
      setError(msg);
    } finally {
      setVideoLoading(false);
    }
  }, [id, token, navigate]);

  useEffect(() => {
    if (autoPlayNext.current && course?.hasVideo && token) {
      autoPlayNext.current = false;
      void loadVideo();
    }
  }, [course, token, loadVideo]);

  const persistProgress = useCallback(
    async (seconds: number) => {
      if (!id || !token || !video || video.trial) return;
      try {
        await savePlaybackProgress(id, seconds);
        lastSaved.current = Date.now();
      } catch {
        // ignore
      }
    },
    [id, token, video],
  );

  const onTimeUpdate = useCallback(
    (seconds: number) => {
      latestTime.current = seconds;
      if (!video || video.trial) return;
      if (Date.now() - lastSaved.current >= 10_000) {
        void persistProgress(seconds);
      }
    },
    [video, persistProgress],
  );

  useEffect(() => {
    return () => {
      if (latestTime.current > 0 && video && !video.trial) {
        void savePlaybackProgress(id!, latestTime.current).catch(() => undefined);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- unmount only
  }, [id, video?.playUrl]);

  useEffect(() => {
    if (!video || !id || !token) return;
    const refreshMs = Math.max(60_000, (video.expiresIn - 300) * 1000);
    const timer = window.setTimeout(() => {
      fetchCourseVideo(id)
        .then((v) => setVideo(v))
        .catch(() => undefined);
    }, refreshMs);
    return () => window.clearTimeout(timer);
  }, [video, id, token]);

  const playEpisode = (episode: CourseCollectionEpisode) => {
    if (episode.courseId === Number(id)) {
      if (!started) void loadVideo();
      return;
    }
    autoPlayNext.current = true;
    const next = new URLSearchParams();
    if (resolvedCollectionId) next.set('collection', String(resolvedCollectionId));
    navigate(`/courses/recorded/${episode.courseId}?${next.toString()}`);
  };

  const onEnded = () => {
    if (!collection || trialEnded || video?.trial) return;
    const currentId = Number(id);
    const idx = collection.items.findIndex((ep) => ep.courseId === currentId);
    const next = collection.items.slice(idx + 1).find((ep) => ep.hasVideo);
    if (!next) return;
    autoPlayNext.current = true;
    const params = new URLSearchParams();
    params.set('collection', String(collection.id));
    navigate(`/courses/recorded/${next.courseId}?${params.toString()}`);
  };

  if (!hydrated || loading) {
    return (
      <div className="courses-page">
        <Thinking variant="page" label="加载课程…" />
      </div>
    );
  }

  if (error && !course) {
    return (
      <div className="courses-page">
        <div className="courses-empty">
          <h2>课程加载失败</h2>
          <p>{error}</p>
          <button
            type="button"
            className="shell-cta shell-cta-sm"
            onClick={() => navigate('/courses')}
          >
            返回课程列表
          </button>
        </div>
      </div>
    );
  }

  if (!course) return null;

  const examType = (course.examType || 'other') as CourseExamType;
  const contentForm = (course.contentForm || 'open') as CourseContentForm;
  const collectionChoices = (course.collections ?? []).map((c) => ({ id: c.id, title: c.title }));

  return (
    <div className="courses-page">
      <Link to="/courses" className="courses-back">
        <ArrowLeft size={16} /> 返回课程中心
      </Link>

      <div
        className="course-play-layout"
        style={{ gridTemplateColumns: collection ? undefined : '1fr' }}
      >
        <div>
          <div style={{ position: 'relative', marginBottom: 24 }}>
            {!started && (
              <div className="course-stage">
                {course.coverUrl ? <img src={course.coverUrl} alt="" /> : null}
                <div className="course-stage-veil">
                  {videoLoading ? (
                    <Thinking label="获取播放地址…" />
                  ) : (
                    <>
                      {!course.hasVideo ? (
                        <p>本课程暂未上传视频</p>
                      ) : (
                        <button
                          type="button"
                          className="shell-cta"
                          onClick={() => void loadVideo()}
                        >
                          {token ? '开始播放' : '登录后观看'}
                        </button>
                      )}
                      {error ? (
                        <p style={{ color: 'var(--shell-danger, #8b1e1e)' }}>{error}</p>
                      ) : null}
                    </>
                  )}
                </div>
              </div>
            )}

            {started && video && (
              <>
                <VideoPlayer
                  key={`${id}-${video.playUrl}`}
                  src={video.playUrl}
                  poster={course.coverUrl || undefined}
                  initialTime={initialTime}
                  trialSeconds={video.trial ? video.trialSeconds : undefined}
                  autoPlay
                  onTimeUpdate={onTimeUpdate}
                  onEnded={onEnded}
                  onTrialEnd={() => setTrialEnded(true)}
                  onError={() => setError('视频加载失败，请重试')}
                />
                {trialEnded && (
                  <div className="course-trial-veil">
                    <div className="course-trial-copy">
                      <Lock size={28} style={{ margin: '0 auto' }} />
                      <h2>开通完整练习</h2>
                      <p>试看已结束。开通会员即可观看完整录播课，并自动记忆播放进度。</p>
                      <div className="course-trial-actions">
                        <button
                          type="button"
                          className="shell-cta shell-cta-ghost courses-overlay-ghost"
                          onClick={() => navigate('/courses')}
                        >
                          返回列表
                        </button>
                        <button
                          type="button"
                          className="shell-cta"
                          onClick={() => navigate('/membership')}
                        >
                          了解会员
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          <div className="course-detail-marks">
            <span className="course-mark">{COURSE_EXAM_TYPE_LABEL[examType] ?? examType}</span>
            <span className="course-mark">
              {COURSE_CONTENT_FORM_LABEL[contentForm] ?? contentForm}
            </span>
            {course.needPaid === 0 ? (
              <span className="course-mark">免费完整观看</span>
            ) : (
              <span className="course-mark">{`试看 ${course.trialSeconds ?? 180} 秒`}</span>
            )}
          </div>
          <h1 className="course-detail-title">{course.title}</h1>
          <div className="course-detail-meta">
            {course.teacherName ? (
              <span>
                <User size={14} /> {course.teacherName}
              </span>
            ) : null}
            {formatDuration(course.videoDuration) ? (
              <span>
                <Clock size={14} /> {formatDuration(course.videoDuration)}
              </span>
            ) : null}
          </div>
          {course.description ? <p className="course-detail-desc">{course.description}</p> : null}
          {video?.trial ? (
            <p className="course-detail-desc">当前为试看模式，完整内容需开通会员。</p>
          ) : null}
        </div>

        {collection ? (
          <EpisodeSidebar
            collection={collection}
            currentCourseId={Number(id)}
            collections={collectionChoices}
            onSelectCollection={(cid) => {
              const next = new URLSearchParams(searchParams);
              next.set('collection', String(cid));
              setSearchParams(next, { replace: true });
            }}
            onSelectEpisode={playEpisode}
          />
        ) : null}
      </div>
    </div>
  );
}
