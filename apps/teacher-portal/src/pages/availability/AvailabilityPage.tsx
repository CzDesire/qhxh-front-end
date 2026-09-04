import { useEffect, useMemo, useState } from 'react';
import { Banner, Button, Card, Stack, TabList, Text, TextInput } from '@qhxh/ui';
import { Tab } from '@astryxdesign/core';
import type { TeacherAvailRuleDto } from '@qhxh/types';
import { PageHeader } from '../../features/teacher/components/PageHeader';
import { AvailabilityMonthCalendar } from '../../features/teacher/components/AvailabilityMonthCalendar';
import { AvailabilityDaySlots } from '../../features/teacher/components/AvailabilityDaySlots';
import {
  useAvailability,
  useAvailabilityMutations,
  useAvailabilityPreview,
} from '../../features/teacher/hooks/useAvailability';
import {
  displayEndTod,
  effectiveWindowsForDate,
  formatYmd,
  hasDayOverride,
  monthCells,
  normalizeTod,
  parseLocalDateTime,
  slotIndexesToWindows,
  weekdayOf,
  windowsToSlotIndexes,
} from '../../features/teacher/utils/datetime';

const WEEKDAY_LABEL = ['', '周一', '周二', '周三', '周四', '周五', '周六', '周日'];

function slotSetToLabel(slots: Set<number>): string {
  const windows = slotIndexesToWindows(1, slots);
  if (windows.length === 0) return '全天不可约';
  return windows.map((w) => `${w.startTod}–${displayEndTod(w.endTod)}`).join('、');
}

function normalizeRules(rules: TeacherAvailRuleDto[]): TeacherAvailRuleDto[] {
  return rules.map((r) => ({
    ...r,
    weekday: Number(r.weekday),
    startTod: normalizeTod(r.startTod),
    endTod: normalizeTod(r.endTod),
  }));
}

export default function AvailabilityPage() {
  const today = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);
  const [month, setMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [selected, setSelected] = useState(today);
  const [view, setView] = useState<'day' | 'template'>('day');
  const [slots, setSlots] = useState<Set<number>>(new Set());
  const [dirty, setDirty] = useState(false);
  const [tplWeekday, setTplWeekday] = useState('1');
  const [tplStart, setTplStart] = useState('09:00');
  const [tplEnd, setTplEnd] = useState('12:00');

  const monthRange = useMemo(() => {
    const cells = monthCells(month);
    return { from: formatYmd(cells[0]), to: formatYmd(cells[41]) };
  }, [month]);

  const mine = useAvailability(monthRange);
  const preview = useAvailabilityPreview(monthRange);
  const { addRule, removeRule, saveDay, clearDay } = useAvailabilityMutations();

  const rules = useMemo(() => normalizeRules(mine.data?.rules || []), [mine.data]);
  const exceptions = mine.data?.exceptions || [];
  const weekday = weekdayOf(selected);
  const selectedYmd = formatYmd(selected);
  const dayOverridden = hasDayOverride(selectedYmd, exceptions);

  const effectiveSlots = useMemo(
    () => windowsToSlotIndexes(effectiveWindowsForDate(selected, rules, exceptions)),
    [selected, rules, exceptions],
  );

  useEffect(() => {
    setSlots(new Set(effectiveSlots));
    setDirty(false);
  }, [selectedYmd, mine.data]);

  const availableDates = useMemo(() => {
    const set = new Set<string>();
    for (const w of preview.data?.freeWindows || []) {
      const start = parseLocalDateTime(w.startTime);
      if (start) set.add(formatYmd(start));
    }
    for (const cell of monthCells(month)) {
      if (effectiveWindowsForDate(cell, rules, exceptions).length > 0) {
        set.add(formatYmd(cell));
      }
    }
    return set;
  }, [preview.data, month, rules, exceptions]);

  const bookedDates = useMemo(() => {
    const set = new Set<string>();
    for (const s of preview.data?.booked || []) {
      if (s.status === 'cancelled') continue;
      const start = parseLocalDateTime(s.startTime);
      if (start) set.add(formatYmd(start));
    }
    return set;
  }, [preview.data]);

  const handleSaveDay = async () => {
    const windows = slotIndexesToWindows(weekday, slots).map((w) => ({
      startTod: w.startTod,
      endTod: w.endTod,
    }));
    await saveDay.mutateAsync({ date: selectedYmd, windows });
    setDirty(false);
  };

  const handleRevokeDay = async () => {
    await clearDay.mutateAsync(selectedYmd);
    setDirty(false);
  };

  const handleAddTemplate = async () => {
    const start = normalizeTod(tplStart);
    const end = normalizeTod(tplEnd);
    if (!start || !end) return;
    await addRule.mutateAsync({
      weekday: Number(tplWeekday),
      startTod: start,
      endTod: end === '24:00' ? '23:59' : end,
    });
  };

  const loadError = mine.isError || preview.isError;

  return (
    <Stack gap={5} padding={0}>
      <PageHeader
        title="可用时间"
        description="按天勾选当天可约时段后保存。循环模板是另一套能力，可单独增加或撤销。"
        extra={
          view === 'day' ? (
            <Button
              label={saveDay.isPending ? '保存中…' : dirty ? '保存当天' : '已保存'}
              variant="primary"
              isDisabled={!dirty || saveDay.isPending}
              isLoading={saveDay.isPending}
              onClick={handleSaveDay}
            />
          ) : undefined
        }
      />

      {loadError ? <Banner status="error" title="可用时间加载失败，请刷新后重试。" /> : null}

      <TabList value={view} onChange={(v) => setView(v as 'day' | 'template')}>
        <Tab value="day" label="按天设置" />
        <Tab value="template" label="循环模板" />
      </TabList>

      {view === 'day' ? (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(280px, 1fr) minmax(320px, 1.1fr)',
            gap: 16,
          }}
        >
          <AvailabilityMonthCalendar
            month={month}
            selected={selected}
            availableDates={availableDates}
            bookedDates={bookedDates}
            onMonthChange={setMonth}
            onSelectDate={(d) => {
              if (dirty && !window.confirm('当天改动尚未保存，切换日期将丢弃。继续？')) return;
              setSelected(d);
            }}
          />
          <Card padding={4}>
            <Stack gap={3}>
              <Text type="large">
                {selectedYmd} {WEEKDAY_LABEL[weekday]}
                {dayOverridden ? ' · 已单独设置' : ''}
              </Text>
              <Text type="supporting">
                当前可约：{slotSetToLabel(dirty ? slots : effectiveSlots)}
              </Text>
              <Text type="supporting">勾选这一天的时段，点右上角「保存当天」。默认全不可约。</Text>
              {dayOverridden ? (
                <Button
                  size="sm"
                  variant="secondary"
                  label={clearDay.isPending ? '撤销中…' : '撤销当天设置（恢复循环模板）'}
                  isDisabled={clearDay.isPending}
                  onClick={handleRevokeDay}
                />
              ) : null}
              <AvailabilityDaySlots
                selectedSlots={slots}
                onChange={(next) => {
                  setSlots(next);
                  setDirty(true);
                }}
              />
            </Stack>
          </Card>
        </div>
      ) : (
        <Card padding={4}>
          <Stack gap={4}>
            <Text type="large">循环模板</Text>
            <Text type="supporting">
              模板按星期几重复生效。某天若单独保存过，以当天设置为准；撤销当天设置后重新走模板。
            </Text>
            <Stack direction="horizontal" gap={3} style={{ flexWrap: 'wrap' }} vAlign="end">
              <TextInput label="星期 1=周一 … 7=周日" value={tplWeekday} onChange={setTplWeekday} />
              <TextInput label="开始 HH:mm" value={tplStart} onChange={setTplStart} />
              <TextInput label="结束 HH:mm" value={tplEnd} onChange={setTplEnd} />
              <Button
                label={addRule.isPending ? '添加中…' : '增加模板'}
                variant="primary"
                isDisabled={addRule.isPending}
                onClick={handleAddTemplate}
              />
            </Stack>
            {rules.length === 0 ? (
              <Text type="supporting">还没有循环模板。不加模板时，只有单独保存过的日期可约。</Text>
            ) : (
              rules.map((rule) => (
                <Stack
                  key={rule.id || `${rule.weekday}-${rule.startTod}`}
                  direction="horizontal"
                  justify="between"
                  vAlign="center"
                >
                  <Text>
                    每{WEEKDAY_LABEL[Number(rule.weekday)] || rule.weekday} {rule.startTod}–
                    {displayEndTod(rule.endTod)}
                  </Text>
                  <Button
                    size="sm"
                    variant="ghost"
                    label="撤销"
                    isDisabled={!rule.id || removeRule.isPending}
                    onClick={() => rule.id && removeRule.mutate(rule.id)}
                  />
                </Stack>
              ))
            )}
          </Stack>
        </Card>
      )}
    </Stack>
  );
}
