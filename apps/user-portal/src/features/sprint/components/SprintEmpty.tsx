import { useNavigate } from 'react-router-dom';
import { Button, EmptyState } from '@qhxh/ui';

const STEPS = ['上传作业', '指定老师', '拿绑定答案'];

export function SprintEmpty() {
  const navigate = useNavigate();
  return (
    <div>
      <EmptyState
        title="还没有交出去的卷"
        description="上传 PDF 或图片，指定一位在职老师。答案会绑在同一条任务上。"
        actions={<Button label="上传作业" onClick={() => navigate('/sprint/new')} />}
      />
      <div
        className="sprint-hero-steps sprint-empty-steps"
        style={{ margin: '0 auto', maxWidth: 560 }}
      >
        {STEPS.map((label, i) => (
          <div
            key={label}
            className="sprint-hero-step"
            style={{ color: 'var(--geist-gray-800, #7d7d7d)' }}
          >
            <span
              className="sprint-hero-step-index"
              style={{ borderColor: 'var(--geist-gray-400, #eaeaea)', color: 'inherit' }}
            >
              {i + 1}
            </span>
            <span>{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
