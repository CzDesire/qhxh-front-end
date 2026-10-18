import { useMemo } from 'react';
import type { TeacherAvailRuleDto } from '@qhxh/types';
import {
  cloneSlotMap,
  slotIndexesToWindows,
  windowsToSlotIndexes,
  type SlotMap,
} from '../utils/datetime';
import { AvailabilitySlotGrid } from './AvailabilitySlotGrid';

const DAYS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];

interface Props {
  rules: TeacherAvailRuleDto[];
  onChange: (rules: TeacherAvailRuleDto[]) => void;
  fullDay?: boolean;
  onColumnInteract?: (weekdayKey: string) => void;
  activeKey?: string | null;
}

function compactHours(hours: number) {
  if (hours === 0) return '';
  return Number.isInteger(hours) ? `${hours}h` : `${hours.toFixed(1)}h`;
}

export function AvailabilityWeekEditor({
  rules,
  onChange,
  fullDay,
  onColumnInteract,
  activeKey,
}: Props) {
  const value = useMemo(() => {
    const next: SlotMap = {};
    for (let weekday = 1; weekday <= 7; weekday++) {
      next[String(weekday)] = windowsToSlotIndexes(
        rules
          .filter((rule) => Number(rule.weekday) === weekday)
          .map((rule) => ({ startTod: rule.startTod, endTod: rule.endTod })),
      );
    }
    return next;
  }, [rules]);

  const columns = useMemo(
    () =>
      DAYS.map((title, index) => {
        const key = String(index + 1);
        const slots = value[key] || new Set<number>();
        const hours = slots.size / 2;
        const segments = slotIndexesToWindows(index + 1, slots).length;
        return {
          key,
          title,
          weekend: index >= 5,
          hours,
          summary: hours > 0 ? `${compactHours(hours)} · ${segments} 段` : '未设置',
        };
      }),
    [value],
  );

  return (
    <AvailabilitySlotGrid
      columns={columns}
      value={value}
      fullDay={fullDay}
      activeKey={activeKey}
      showBookedLegend={false}
      onColumnInteract={onColumnInteract}
      onChange={(next) => {
        const cloned = cloneSlotMap(next);
        const out: TeacherAvailRuleDto[] = [];
        for (let weekday = 1; weekday <= 7; weekday++) {
          out.push(
            ...slotIndexesToWindows(weekday, cloned[String(weekday)] || []).map((window) => ({
              weekday: window.weekday,
              startTod: window.startTod,
              endTod: window.endTod,
            })),
          );
        }
        onChange(out);
      }}
    />
  );
}
