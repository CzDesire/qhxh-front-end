import { SPRINT_TEACHER_STATUS_TABS } from '@qhxh/utils';

interface SprintStatusTabsProps {
  value: string;
  onChange: (value: string) => void;
}

export function SprintStatusTabs({ value, onChange }: SprintStatusTabsProps) {
  return (
    <div className="sprint-tabs" aria-label="按状态筛选">
      {SPRINT_TEACHER_STATUS_TABS.map((tab) => (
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
