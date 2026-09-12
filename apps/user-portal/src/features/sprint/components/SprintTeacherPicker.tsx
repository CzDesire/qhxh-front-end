import { useMemo, useState } from 'react';
import { Text } from '@qhxh/ui';
import type { SprintTeacherOptionDto } from '@qhxh/types';
import { SprintTeacherCard } from './SprintTeacherCard';

interface SprintTeacherPickerProps {
  teachers: SprintTeacherOptionDto[];
  value: number | null;
  subjectFilter: string;
  onSubjectFilter: (subject: string) => void;
  onChange: (teacherId: number) => void;
}

export function SprintTeacherPicker({
  teachers,
  value,
  subjectFilter,
  onSubjectFilter,
  onChange,
}: SprintTeacherPickerProps) {
  const [query, setQuery] = useState('');

  const subjects = useMemo(() => {
    const set = new Set<string>();
    teachers.forEach((t) => (t.subjects || []).forEach((s) => s && set.add(s)));
    return Array.from(set);
  }, [teachers]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return teachers.filter((t) => {
      if (subjectFilter && !(t.subjects || []).includes(subjectFilter)) return false;
      if (!q) return true;
      const hay = `${t.displayName} ${t.title || ''} ${(t.subjects || []).join(' ')}`.toLowerCase();
      return hay.includes(q);
    });
  }, [teachers, subjectFilter, query]);

  return (
    <div>
      <Text type="label" weight="medium">
        指定教师
      </Text>
      {subjects.length > 0 ? (
        <div className="sprint-chip-row" style={{ marginTop: 10 }}>
          {[{ key: '', label: '全部' }, ...subjects.map((s) => ({ key: s, label: s }))].map(
            (opt) => (
              <button
                key={opt.key || 'all'}
                type="button"
                className="sprint-tab"
                aria-pressed={subjectFilter === opt.key}
                onClick={() => onSubjectFilter(opt.key)}
              >
                {opt.label}
              </button>
            ),
          )}
        </div>
      ) : null}
      {teachers.length > 6 ? (
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="搜索老师姓名或科目"
          style={{
            marginTop: 12,
            width: '100%',
            height: 40,
            borderRadius: 10,
            border: '1px solid var(--color-border)',
            paddingInline: 12,
            font: 'inherit',
          }}
        />
      ) : null}
      <div
        className="sprint-teacher-grid"
        role="radiogroup"
        aria-label="指定教师"
        style={{ marginTop: 12 }}
      >
        {filtered.map((t) => (
          <SprintTeacherCard
            key={t.teacherId}
            teacher={t}
            selected={value === t.teacherId}
            onSelect={() => onChange(t.teacherId)}
          />
        ))}
      </div>
      {filtered.length === 0 ? (
        <Text type="supporting" color="secondary" style={{ display: 'block', marginTop: 12 }}>
          没有符合筛选的老师
        </Text>
      ) : null}
    </div>
  );
}
