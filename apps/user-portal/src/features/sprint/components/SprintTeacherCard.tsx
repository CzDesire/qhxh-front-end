import { TeacherAvatar, Text } from '@qhxh/ui';
import type { SprintTeacherOptionDto } from '@qhxh/types';

interface SprintTeacherCardProps {
  teacher: SprintTeacherOptionDto;
  selected: boolean;
  onSelect: () => void;
}

export function SprintTeacherCard({ teacher, selected, onSelect }: SprintTeacherCardProps) {
  const subjects = (teacher.subjects || []).filter(Boolean);
  const extra = subjects.length > 3 ? subjects.length - 3 : 0;
  const shown = subjects.slice(0, 3);

  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      className="sprint-teacher-card"
      onClick={onSelect}
    >
      <TeacherAvatar name={teacher.displayName} src={teacher.avatarUrl} size={56} />
      <div style={{ minWidth: 0, flex: 1 }}>
        <Text type="large" style={{ display: 'block' }}>
          {teacher.displayName}
        </Text>
        {teacher.title ? (
          <Text type="supporting" color="secondary" style={{ display: 'block', marginTop: 2 }}>
            {teacher.title}
          </Text>
        ) : null}
        {shown.length > 0 ? (
          <div className="sprint-chip-row" style={{ marginTop: 8 }}>
            {shown.map((s) => (
              <span key={s} className="sprint-pill">
                {s}
              </span>
            ))}
            {extra > 0 ? <span className="sprint-pill">+{extra}</span> : null}
          </div>
        ) : null}
      </div>
    </button>
  );
}
