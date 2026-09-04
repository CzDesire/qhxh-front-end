import { Button, Stack, Text } from '@qhxh/ui';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { formatYmd, monthCells, sameDay } from '../utils/datetime';

const WEEKDAYS = ['一', '二', '三', '四', '五', '六', '日'];

interface Props {
  month: Date;
  selected: Date;
  availableDates: Set<string>;
  bookedDates: Set<string>;
  onMonthChange: (month: Date) => void;
  onSelectDate: (date: Date) => void;
}

export function AvailabilityMonthCalendar({
  month,
  selected,
  availableDates,
  bookedDates,
  onMonthChange,
  onSelectDate,
}: Props) {
  const cells = monthCells(month);
  const title = `${month.getFullYear()}年${month.getMonth() + 1}月`;

  return (
    <div
      style={{
        border: '1px solid var(--color-border)',
        borderRadius: 'var(--radius-md)',
        background: 'var(--color-background-100)',
        padding: 12,
      }}
    >
      <Stack direction="horizontal" justify="between" vAlign="center" style={{ marginBottom: 8 }}>
        <Button
          label="上一月"
          size="sm"
          variant="secondary"
          isIconOnly
          icon={<ChevronLeft size={16} />}
          onClick={() => onMonthChange(new Date(month.getFullYear(), month.getMonth() - 1, 1))}
        />
        <Text type="large">{title}</Text>
        <Button
          label="下一月"
          size="sm"
          variant="secondary"
          isIconOnly
          icon={<ChevronRight size={16} />}
          onClick={() => onMonthChange(new Date(month.getFullYear(), month.getMonth() + 1, 1))}
        />
      </Stack>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(7, 1fr)',
          gap: 4,
          textAlign: 'center',
        }}
      >
        {WEEKDAYS.map((d) => (
          <Text key={d} type="supporting">
            {d}
          </Text>
        ))}
        {cells.map((day) => {
          const ymd = formatYmd(day);
          const inMonth = day.getMonth() === month.getMonth();
          const isSelected = sameDay(day, selected);
          const isToday = sameDay(day, new Date());
          const hasAvail = availableDates.has(ymd);
          const hasBooked = bookedDates.has(ymd);
          return (
            <button
              key={ymd}
              type="button"
              onClick={() => onSelectDate(day)}
              style={{
                border: isSelected
                  ? '1px solid var(--color-gray-900)'
                  : isToday
                    ? '1px solid var(--color-gray-400)'
                    : '1px solid transparent',
                borderRadius: 8,
                minHeight: 44,
                padding: '4px 0 6px',
                background: isSelected ? 'var(--color-gray-900)' : 'transparent',
                color: isSelected
                  ? 'var(--color-background-100)'
                  : inMonth
                    ? 'inherit'
                    : 'var(--color-gray-400)',
                cursor: 'pointer',
              }}
            >
              <div style={{ fontSize: 13 }}>{day.getDate()}</div>
              <div style={{ display: 'flex', justifyContent: 'center', gap: 3, height: 6 }}>
                {hasAvail ? (
                  <span
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: 99,
                      background: isSelected
                        ? 'var(--color-background-100)'
                        : 'var(--color-gray-900)',
                    }}
                  />
                ) : null}
                {hasBooked ? (
                  <span
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: 99,
                      background: isSelected ? 'var(--color-gray-400)' : 'var(--color-gray-500)',
                    }}
                  />
                ) : null}
              </div>
            </button>
          );
        })}
      </div>
      <Stack direction="horizontal" gap={3} style={{ marginTop: 10 }}>
        <Text type="supporting">● 有空档</Text>
        <Text type="supporting">○ 已有课</Text>
        <Text type="supporting">点日期再选当天 24 小时时段</Text>
      </Stack>
    </div>
  );
}
