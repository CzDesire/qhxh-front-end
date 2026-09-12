import { useNavigate } from 'react-router-dom';
import { StatusStepper, TeacherAvatar, Text } from '@qhxh/ui';
import type { SprintTaskDto } from '@qhxh/types';
import { SPRINT_STEPS, formatRelativeTime, sprintStepIndex } from '@qhxh/utils';

interface SprintTaskCardProps {
  task: SprintTaskDto;
}

export function SprintTaskCard({ task }: SprintTaskCardProps) {
  const navigate = useNavigate();
  const cancelled = task.status === 'cancelled';
  const name = task.teacherName || '教师';

  return (
    <button
      type="button"
      className="sprint-task-card"
      onClick={() => navigate(`/sprint/${task.id}`)}
    >
      <div className="sprint-task-body">
        <TeacherAvatar name={name} src={task.teacherAvatarUrl} size={48} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <Text type="large" style={{ display: 'block' }}>
            {task.title}
          </Text>
          <Text type="supporting" color="secondary" style={{ display: 'block', marginTop: 4 }}>
            {name}
            {task.teacherTitle ? ` · ${task.teacherTitle}` : ''}
            {task.createdAt ? ` · ${formatRelativeTime(task.createdAt)}` : ''}
            {typeof task.fileCount === 'number' ? ` · ${task.fileCount} 个文件` : ''}
          </Text>
        </div>
        <StatusStepper
          steps={SPRINT_STEPS}
          currentIndex={sprintStepIndex(task.status)}
          cancelled={cancelled}
          compact
        />
      </div>
    </button>
  );
}
