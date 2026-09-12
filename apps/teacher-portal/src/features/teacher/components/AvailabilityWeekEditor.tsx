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
}

export function AvailabilityWeekEditor({ rules, onChange, fullDay, onColumnInteract }: Props) {
  const columns = useMemo(
    () => DAYS.map((title, index) => ({ key: String(index + 1), title })),
    [],
  );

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

  return (
    <AvailabilitySlotGrid
      columns={columns}
      value={value}
      fullDay={fullDay}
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
