import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button, Card, NumberInput, Stack, Text } from '@qhxh/ui';
import { ArrowLeft } from 'lucide-react';
import { CommentEditor } from '../../features/teacher/components/CommentEditor';

const QUICK_COMMENTS = ['优秀', '思路清晰', '需加强语法', '注意拼写', '结构完整'];

export default function GradingDetailPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [score, setScore] = useState<number | null>(null);
  const [comment, setComment] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // TODO: submit grading
    navigate('/grading');
  };

  return (
    <Stack gap={6} padding={0}>
      <Stack direction="horizontal" gap={3} vAlign="center">
        <Button
          label="返回"
          icon={<ArrowLeft size={16} />}
          variant="secondary"
          size="sm"
          isIconOnly
          onClick={() => navigate('/grading')}
        />
        <Text type="display-2" as="h1">
          批改详情 #{id}
        </Text>
      </Stack>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: 'var(--spacing-6)',
        }}
      >
        <Card padding={4}>
          <Stack gap={4}>
            <Text type="large" as="h2">
              学生答案
            </Text>
            <div
              style={{
                minHeight: 240,
                color: 'var(--color-text-secondary)',
              }}
            >
              学生答案区域（图片 / PDF / 文字）
            </div>
          </Stack>
        </Card>

        <Card padding={4}>
          <form onSubmit={handleSubmit}>
            <Stack gap={4}>
              <Text type="large" as="h2">
                评分面板
              </Text>
              <NumberInput
                label="分数"
                value={score}
                onChange={setScore}
                placeholder="输入分数"
                isRequired
              />

              <Stack gap={2}>
                <Text type="label">快捷评语</Text>
                <Stack direction="horizontal" gap={2} wrap="wrap">
                  {QUICK_COMMENTS.map((text) => (
                    <Button
                      key={text}
                      type="button"
                      label={text}
                      variant="secondary"
                      size="sm"
                      onClick={() => setComment((prev) => (prev ? `${prev}，${text}` : text))}
                    />
                  ))}
                </Stack>
              </Stack>

              <CommentEditor label="评语" value={comment} onChange={setComment} />

              <Stack direction="horizontal" gap={3} justify="end">
                <Button
                  type="button"
                  label="取消"
                  variant="secondary"
                  onClick={() => navigate('/grading')}
                />
                <Button type="submit" label="提交批改" variant="primary" />
              </Stack>
            </Stack>
          </form>
        </Card>
      </div>
    </Stack>
  );
}
