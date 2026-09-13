import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Stack, Text, Thinking } from '@qhxh/ui';
import { AlevelPageShell } from '../../features/alevel/components/AlevelPageShell';
import { ImageUploader } from '../../features/alevel/components/ImageUploader';
import {
  usePhotoHistory,
  useSubmitPhotoCorrection,
} from '../../features/alevel/hooks/usePhotoCorrection';
import { formatRelativeTime, subjectLabel } from '../../features/alevel/utils/labels';
import { useAlevelSubjects } from '../../features/alevel/hooks/useAlevelSubjects';
import '../../features/alevel/alevel.css';

export default function PhotoUploadPage() {
  const navigate = useNavigate();
  const [imageUrl, setImageUrl] = useState<string | undefined>();
  const [subject, setSubject] = useState('');
  const submit = useSubmitPhotoCorrection();
  const { data: history = [] } = usePhotoHistory();
  const { data: catalog = [] } = useAlevelSubjects();
  const subjectOptions = [
    { key: '', label: '自动检测' },
    ...catalog.map((item) => ({ key: item.id, label: item.name || subjectLabel(item.id) })),
  ];

  const handleSubmit = async () => {
    if (!imageUrl) return;
    const result = await submit.mutateAsync({
      imageUrl,
      subject: subject || undefined,
    });
    navigate(`/alevel/photo-upload/result/${result.id}`);
  };

  if (submit.isPending) {
    return <Thinking variant="page" label="加载中…" />;
  }

  return (
    <AlevelPageShell maxWidth={760}>
      <div className="alevel-hero">
        <div>
          <div className="shell-kicker">
            <i /> 拍照批改
          </div>
          <h1 className="shell-display">拍照上传批改</h1>
          <p className="alevel-hero-desc">拍下手写答案或题目，立刻看到分数与解析。</p>
        </div>
        <button
          type="button"
          className="shell-cta shell-cta-sm shell-cta-ghost"
          onClick={() => navigate('/alevel')}
        >
          返回
        </button>
      </div>

      <ImageUploader value={imageUrl} onChange={setImageUrl} variant="zone" />

      <Stack gap={2}>
        <Text type="label" weight="medium">
          科目（可选，帮助识别更准）
        </Text>
        <div className="alevel-chip-row">
          {subjectOptions.map((opt) => (
            <button
              key={opt.key || 'auto'}
              type="button"
              className={`alevel-chip${subject === opt.key ? ' active' : ''}`}
              onClick={() => setSubject(opt.key)}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </Stack>

      <Stack direction="horizontal" gap={2} hAlign="end">
        <button
          type="button"
          className="shell-cta shell-cta-sm shell-cta-ghost"
          onClick={() => navigate('/alevel')}
        >
          取消
        </button>
        <button
          type="button"
          className="shell-cta"
          disabled={!imageUrl || submit.isPending}
          onClick={() => void handleSubmit()}
        >
          提交批改
        </button>
      </Stack>

      {history.length > 0 && (
        <section>
          <div className="alevel-section-title">最近拍照记录</div>
          <div className="alevel-activity-list">
            {history.slice(0, 5).map((item) => (
              <button
                key={item.id}
                type="button"
                className="alevel-activity-item"
                onClick={() => navigate(`/alevel/photo-upload/result/${item.id}`)}
              >
                <img
                  src={item.imageUrl}
                  alt=""
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 'var(--shell-radius, 4px)',
                    objectFit: 'cover',
                    border: '1px solid var(--shell-hairline-strong, #00000014)',
                  }}
                />
                <span className="body">
                  <div className="title">
                    {item.subject ? subjectLabel(item.subject) : '未指定科目'}
                    {item.score != null ? ` · ${item.score}/${item.maxScore}` : ''}
                  </div>
                  <div className="sub">
                    {item.status === 'manual_review'
                      ? '人工复核中'
                      : item.status === 'processing'
                        ? '处理中'
                        : '已完成'}
                  </div>
                </span>
                <span className="time">{formatRelativeTime(item.createdAt)}</span>
              </button>
            ))}
          </div>
        </section>
      )}
    </AlevelPageShell>
  );
}
