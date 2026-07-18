import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Stack, Text, Thinking } from '@qhxh/ui';
import { Heading } from '@astryxdesign/core/Heading';
import { AlevelPageShell } from '../../features/alevel/components/AlevelPageShell';
import { ImageUploader } from '../../features/alevel/components/ImageUploader';
import {
  usePhotoHistory,
  useSubmitPhotoCorrection,
} from '../../features/alevel/hooks/usePhotoCorrection';
import { formatRelativeTime, subjectLabel } from '../../features/alevel/utils/labels';
import {
  ALEVEL_SUBJECT_LABELS,
  type AlevelSubject,
} from '@qhxh/types';
import '../../features/alevel/alevel.css';

const SUBJECT_OPTIONS: { key: '' | AlevelSubject; label: string }[] = [
  { key: '', label: '自动检测' },
  ...Object.entries(ALEVEL_SUBJECT_LABELS).map(([key, label]) => ({
    key: key as AlevelSubject,
    label,
  })),
];

export default function PhotoUploadPage() {
  const navigate = useNavigate();
  const [imageUrl, setImageUrl] = useState<string | undefined>();
  const [subject, setSubject] = useState<'' | AlevelSubject>('');
  const submit = useSubmitPhotoCorrection();
  const { data: history = [] } = usePhotoHistory();

  const handleSubmit = async () => {
    if (!imageUrl) return;
    const result = await submit.mutateAsync({
      imageUrl,
      subject: subject || undefined,
    });
    navigate(`/alevel/photo-upload/result/${result.id}`);
  };

  if (submit.isPending) {
    return <Thinking variant="page" label="Thinking · 深度思考中" />;
  }

  return (
    <AlevelPageShell maxWidth={760}>
      <div className="alevel-hero">
        <div>
          <div className="alevel-kicker">Photo Correction</div>
          <Heading level={1}>拍照上传批改</Heading>
          <p className="alevel-hero-desc">
            拍照上传你的 A-Level 题目或手写答案，AI 将自动识别并批改。
          </p>
        </div>
        <Button variant="ghost" size="sm" label="返回" onClick={() => navigate('/alevel')} />
      </div>

      <ImageUploader value={imageUrl} onChange={setImageUrl} variant="zone" />

      <Stack gap={2}>
        <Text type="label" weight="medium">
          科目（可选，帮助 AI 更精准识别）
        </Text>
        <div className="alevel-chip-row">
          {SUBJECT_OPTIONS.map((opt) => (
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
        <Button variant="secondary" label="取消" onClick={() => navigate('/alevel')} />
        <Button
          label="提交批改"
          isDisabled={!imageUrl || submit.isPending}
          onClick={() => void handleSubmit()}
        />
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
                    borderRadius: 8,
                    objectFit: 'cover',
                    border: '1px solid var(--color-border)',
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
