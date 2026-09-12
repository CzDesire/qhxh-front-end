import { SPRINT_STATUS_TABS, SPRINT_TEACHER_STATUS_TABS } from '@qhxh/utils';

interface SprintStatusTabsProps {
  value: string;
  onChange: (value: string) => void;
  variant?: 'student' | 'teacher';
}

export function SprintStatusTabs({ value, onChange, variant = 'student' }: SprintStatusTabsProps) {
  const tabs = variant === 'teacher' ? SPRINT_TEACHER_STATUS_TABS : SPRINT_STATUS_TABS;
  return (
    <div className="sprint-tabs" aria-label="按状态筛选">
      {tabs.map((tab) => (
        <button
          key={tab.value || 'all'}
          type="button"
          className="sprint-tab"
          aria-pressed={value === tab.value}
          onClick={() => onChange(tab.value)}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
