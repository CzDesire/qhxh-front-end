import { useNavigate } from 'react-router-dom';
import { StatusStepper, TeacherAvatar, Text } from '@qhxh/ui';
import type { SprintTaskDto } from '@qhxh/types';
import { SPRINT_STEPS, formatRelativeTime, sprintStepIndex } from '@qhxh/utils';

interface SprintInboxCardProps {
  task: SprintTaskDto;
}

export function SprintInboxCard({ task }: SprintInboxCardProps) {
  const navigate = useNavigate();
  const cancelled = task.status === 'cancelled';
  const name = task.studentName || '学员';

  return (
    <button
      type="button"
      className={`sprint-inbox-card${task.status === 'pending_teacher' ? ' is-pending' : ''}`}
      onClick={() => navigate(`/sprint/${task.id}`)}
    >
      <div className="sprint-task-body">
        <TeacherAvatar name={name} src={task.studentAvatarUrl} size={48} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <Text type="large" style={{ display: 'block' }}>
            {task.title}
          </Text>
          <Text type="supporting" color="secondary" style={{ display: 'block', marginTop: 4 }}>
            {name}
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
