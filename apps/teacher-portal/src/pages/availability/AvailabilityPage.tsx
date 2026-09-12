import { useEffect, useMemo, useRef, useState } from 'react';
import { Banner, Button, Card, Stack, TabList, Text } from '@qhxh/ui';
import { Tab } from '@astryxdesign/core';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { ScheduleDto, TeacherAvailRuleDto } from '@qhxh/types';
import { PageHeader } from '../../features/teacher/components/PageHeader';
import { AvailabilitySlotGrid } from '../../features/teacher/components/AvailabilitySlotGrid';
import { AvailabilityWeekEditor } from '../../features/teacher/components/AvailabilityWeekEditor';
import {
  useAvailability,
  useAvailabilityMutations,
  useAvailabilityPreview,
} from '../../features/teacher/hooks/useAvailability';
import {
  addDays,
  applyWorkdayPreset,
  cloneSlotMap,
  copySlots,
  displayEndTod,
  effectiveWindowsForDate,
  formatSlotSummary,
  formatYmd,
  hasDayOverride,
  hourRangeSlots,
  normalizeTod,
  parseLocalDateTime,
  sameDay,
  slotIndexesToWindows,
  slotSetsEqual,
  weekDates,
  weekdayOf,
  windowsToSlotIndexes,
  type SlotMap,
} from '../../features/teacher/utils/datetime';

const WEEKDAY_LABEL = ['', '周一', '周二', '周三', '周四', '周五', '周六', '周日'];

function normalizeRules(rules: TeacherAvailRuleDto[]): TeacherAvailRuleDto[] {
  return rules.map((r) => ({
    ...r,
    weekday: Number(r.weekday),
    startTod: normalizeTod(r.startTod),
    endTod: normalizeTod(r.endTod),
  }));
}

function bookedByDate(booked: ScheduleDto[], dates: Date[]) {
  const out: Record<string, { index: number; label?: string }[]> = {};
  for (const date of dates) out[formatYmd(date)] = [];
  for (const item of booked) {
    if (item.status === 'cancelled') continue;
    const start = parseLocalDateTime(item.startTime);
    const end = parseLocalDateTime(item.endTime);
    if (!start || !end) continue;
    const ymd = formatYmd(start);
    if (!out[ymd]) continue;
    const startIdx = Math.floor((start.getHours() * 60 + start.getMinutes()) / 30);
    const endIdx = Math.max(startIdx + 1, Math.ceil((end.getHours() * 60 + end.getMinutes()) / 30));
    for (let index = startIdx; index < endIdx && index < 48; index++) {
      out[ymd].push({ index, label: item.studentName || item.title || '已有课' });
    }
  }
  return out;
}

function confirmDiscard(dirty: boolean) {
  if (!dirty) return true;
  return window.confirm('改动尚未保存，切换将丢弃。继续？');
}

function draftFromWeek(
  dates: Date[],
  rules: TeacherAvailRuleDto[],
  exceptions: { date: string; kind: string; startTod?: string | null; endTod?: string | null }[],
): SlotMap {
  const next: SlotMap = {};
  for (const date of dates) {
    next[formatYmd(date)] = windowsToSlotIndexes(effectiveWindowsForDate(date, rules, exceptions));
  }
  return next;
}

export default function AvailabilityPage() {
  const today = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);
  const [weekAnchor, setWeekAnchor] = useState(today);
  const [view, setView] = useState<'week' | 'template'>('week');
  const [draft, setDraft] = useState<SlotMap>({});
  const [baseline, setBaseline] = useState<SlotMap>({});
  const [tplDraft, setTplDraft] = useState<TeacherAvailRuleDto[]>([]);
  const [tplDirty, setTplDirty] = useState(false);
  const [fullDay, setFullDay] = useState(false);
  const [focusKey, setFocusKey] = useState<string | null>(null);
  const [tplFocus, setTplFocus] = useState('1');

  const dates = useMemo(() => weekDates(weekAnchor), [weekAnchor]);
  const weekKeys = useMemo(() => dates.map((d) => formatYmd(d)), [dates]);
  const range = useMemo(() => ({ from: formatYmd(dates[0]), to: formatYmd(dates[6]) }), [dates]);

  const mine = useAvailability(range);
  const preview = useAvailabilityPreview(range);
  const { saveDays, saveRules, clearDays } = useAvailabilityMutations();

  const rules = useMemo(() => normalizeRules(mine.data?.rules || []), [mine.data]);
  const exceptions = mine.data?.exceptions || [];
  const weekRangeKey = `${range.from}:${range.to}`;
  const dirtyRef = useRef(false);
  const loadedRangeRef = useRef('');

  useEffect(() => {
    if (!mine.isSuccess) return;
    const sameWeek = loadedRangeRef.current === weekRangeKey;
    if (sameWeek && dirtyRef.current) return;
    const next = draftFromWeek(dates, rules, exceptions);
    setDraft(next);
    setBaseline(cloneSlotMap(next));
    loadedRangeRef.current = weekRangeKey;
    const todayKey = formatYmd(today);
    setFocusKey(weekKeys.includes(todayKey) ? todayKey : weekKeys[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- hydrate from server when the week or payload arrives
  }, [weekRangeKey, mine.isSuccess, mine.data]);

  useEffect(() => {
    if (!tplDirty) setTplDraft(rules);
  }, [rules, tplDirty]);

  const dirtyDates = useMemo(
    () => weekKeys.filter((key) => !slotSetsEqual(draft[key], baseline[key])),
    [weekKeys, draft, baseline],
  );
  const weekDirty = dirtyDates.length > 0;
  dirtyRef.current = weekDirty;
  const loadError = mine.isError || preview.isError;
  const weekOverridden = dates.filter((date) => hasDayOverride(formatYmd(date), exceptions));
  const booked = useMemo(
    () => bookedByDate(preview.data?.booked || [], dates),
    [preview.data, dates],
  );

  const columns = dates.map((date) => {
    const ymd = formatYmd(date);
    const weekday = weekdayOf(date);
    return {
      key: ymd,
      title: WEEKDAY_LABEL[weekday],
      subtitle: `${date.getMonth() + 1}/${date.getDate()}`,
      hint: hasDayOverride(ymd, exceptions) ? '单独设置' : undefined,
      today: sameDay(date, today),
    };
  });

  const weekTitle = `${dates[0].getMonth() + 1}月${dates[0].getDate()}日 – ${dates[6].getMonth() + 1}月${dates[6].getDate()}日`;
  const focusDate = dates.find((date) => formatYmd(date) === focusKey) || dates[0];
  const focusWeekday = weekdayOf(focusDate);

  const selectedSummary = weekKeys
    .map((key, index) => {
      const slots = draft[key];
      if (!slots || slots.size === 0) return null;
      return `${WEEKDAY_LABEL[weekdayOf(dates[index])]} ${formatSlotSummary(slots)}`;
    })
    .filter(Boolean);

  const goWeek = (delta: number) => {
    if (!confirmDiscard(weekDirty)) return;
    setWeekAnchor((prev) => addDays(prev, delta * 7));
  };

  const handleSaveWeek = async () => {
    await saveDays.mutateAsync(
      dirtyDates.map((date) => {
        const day = dates.find((d) => formatYmd(d) === date)!;
        return {
          date,
          windows: slotIndexesToWindows(weekdayOf(day), draft[date] || []).map((window) => ({
            startTod: window.startTod,
            endTod: window.endTod,
          })),
        };
      }),
    );
    setBaseline(cloneSlotMap(draft));
  };

  const handleRevokeWeek = async () => {
    const ids = weekOverridden.map((date) => formatYmd(date));
    if (ids.length === 0) return;
    await clearDays.mutateAsync(ids);
    const remaining = exceptions.filter((ex) => !ids.includes(ex.date));
    const next = draftFromWeek(dates, rules, remaining);
    setDraft(next);
    setBaseline(cloneSlotMap(next));
  };

  const handleSaveTemplate = async () => {
    await saveRules.mutateAsync(tplDraft);
    setTplDirty(false);
  };

  const applyPreset = (next: SlotMap) => {
    setDraft(next);
    setFocusKey(weekKeys[0]);
  };

  const copyFocusToWeekdays = () => {
    if (!focusKey) return;
    const targets = weekKeys.filter((_, index) => index < 5 && weekKeys[index] !== focusKey);
    setDraft(copySlots(draft, focusKey, targets));
  };

  const copyFocusTemplateToWeekdays = () => {
    const sourceDay = Number(tplFocus) || 1;
    const sourceWindows = tplDraft.filter((rule) => Number(rule.weekday) === sourceDay);
    const next = tplDraft.filter((rule) => {
      const day = Number(rule.weekday);
      return day === sourceDay || day === 6 || day === 7;
    });
    for (let weekday = 1; weekday <= 5; weekday++) {
      if (weekday === sourceDay) continue;
      for (const window of sourceWindows) {
        next.push({ weekday, startTod: window.startTod, endTod: window.endTod });
      }
    }
    setTplDraft(next);
    setTplDirty(true);
  };

  return (
    <Stack gap={5} padding={0}>
      <PageHeader
        title="可用时间"
        description="按 Zoom 约时间的方式，在周历上拖选可约时段。一次可划过多天，不必先点日期再逐格勾选。"
        extra={
          view === 'week' ? (
            <Button
              label={
                saveDays.isPending
                  ? '保存中…'
                  : weekDirty
                    ? `保存本周（${dirtyDates.length} 天）`
                    : '已保存'
              }
              variant="primary"
              isDisabled={!weekDirty || saveDays.isPending}
              isLoading={saveDays.isPending}
              onClick={handleSaveWeek}
            />
          ) : (
            <Button
              label={saveRules.isPending ? '保存中…' : tplDirty ? '保存每周重复' : '已保存'}
              variant="primary"
              isDisabled={!tplDirty || saveRules.isPending}
              isLoading={saveRules.isPending}
              onClick={handleSaveTemplate}
            />
          )
        }
      />

      {loadError ? <Banner status="error" title="可用时间加载失败，请刷新后重试。" /> : null}

      <TabList
        value={view}
        onChange={(next) => {
          const leavingDirty = view === 'week' ? weekDirty : tplDirty;
          if (!confirmDiscard(leavingDirty)) return;
          setView(next as 'week' | 'template');
        }}
      >
        <Tab value="week" label="按周勾选" />
        <Tab value="template" label="每周重复" />
      </TabList>

      {view === 'week' ? (
        <Stack gap={4}>
          <Stack
            direction="horizontal"
            justify="between"
            vAlign="center"
            style={{ flexWrap: 'wrap' }}
            gap={3}
          >
            <Stack direction="horizontal" gap={2} vAlign="center">
              <Button
                label="上一周"
                size="sm"
                variant="secondary"
                isIconOnly
                icon={<ChevronLeft size={16} />}
                onClick={() => goWeek(-1)}
              />
              <Text type="large">{weekTitle}</Text>
              <Button
                label="下一周"
                size="sm"
                variant="secondary"
                isIconOnly
                icon={<ChevronRight size={16} />}
                onClick={() => goWeek(1)}
              />
              <Button
                size="sm"
                variant="ghost"
                label="本周"
                onClick={() => {
                  if (!confirmDiscard(weekDirty)) return;
                  setWeekAnchor(today);
                }}
              />
            </Stack>
            <Stack direction="horizontal" gap={2} style={{ flexWrap: 'wrap' }}>
              <Button
                size="sm"
                variant="secondary"
                label={fullDay ? '显示 07:00–22:00' : '显示 24 小时'}
                onClick={() => setFullDay((v) => !v)}
              />
              <Button
                size="sm"
                variant="secondary"
                label="工作日 09:00–21:00"
                onClick={() => applyPreset(applyWorkdayPreset(weekKeys))}
              />
              <Button
                size="sm"
                variant="secondary"
                label="每天 09:00–18:00"
                onClick={() => {
                  const slots = hourRangeSlots(9, 18);
                  const next: SlotMap = {};
                  for (const key of weekKeys) next[key] = new Set(slots);
                  applyPreset(next);
                }}
              />
              <Button
                size="sm"
                variant="ghost"
                label="清空本周"
                onClick={() => {
                  const next: SlotMap = {};
                  for (const key of weekKeys) next[key] = new Set();
                  applyPreset(next);
                }}
              />
            </Stack>
          </Stack>

          <AvailabilitySlotGrid
            columns={columns}
            value={draft}
            booked={booked}
            fullDay={fullDay}
            onColumnInteract={setFocusKey}
            onChange={setDraft}
          />

          <Card padding={4}>
            <Stack gap={3}>
              <Stack
                direction="horizontal"
                justify="between"
                vAlign="center"
                style={{ flexWrap: 'wrap' }}
                gap={3}
              >
                <Text type="large">
                  已选 {selectedSummary.length} 天
                  {focusKey ? ` · 当前列 ${WEEKDAY_LABEL[focusWeekday]}` : ''}
                </Text>
                <Stack direction="horizontal" gap={2} style={{ flexWrap: 'wrap' }}>
                  <Button
                    size="sm"
                    variant="secondary"
                    label={`把${WEEKDAY_LABEL[focusWeekday]}套用到工作日`}
                    onClick={copyFocusToWeekdays}
                  />
                  {weekOverridden.length > 0 ? (
                    <Button
                      size="sm"
                      variant="ghost"
                      label={clearDays.isPending ? '撤销中…' : '撤销本周单独设置'}
                      isDisabled={clearDays.isPending}
                      onClick={handleRevokeWeek}
                    />
                  ) : null}
                </Stack>
              </Stack>
              <Text type="supporting">
                {selectedSummary.length === 0
                  ? '本周尚未勾选可约时段。默认全不可约。'
                  : selectedSummary.join('；')}
              </Text>
            </Stack>
          </Card>
        </Stack>
      ) : (
        <Stack gap={4}>
          <Stack
            direction="horizontal"
            justify="between"
            vAlign="center"
            style={{ flexWrap: 'wrap' }}
            gap={3}
          >
            <Text type="supporting">
              按星期几重复生效。某天若在「按周勾选」里单独保存过，以当天为准；撤销当天后重新走这里。
            </Text>
            <Stack direction="horizontal" gap={2} style={{ flexWrap: 'wrap' }}>
              <Button
                size="sm"
                variant="secondary"
                label={fullDay ? '显示 07:00–22:00' : '显示 24 小时'}
                onClick={() => setFullDay((v) => !v)}
              />
              <Button
                size="sm"
                variant="secondary"
                label="工作日 09:00–21:00"
                onClick={() => {
                  setTplDraft(
                    [1, 2, 3, 4, 5].flatMap((weekday) =>
                      slotIndexesToWindows(weekday, hourRangeSlots(9, 21)).map((window) => ({
                        weekday: window.weekday,
                        startTod: window.startTod,
                        endTod: window.endTod,
                      })),
                    ),
                  );
                  setTplDirty(true);
                }}
              />
              <Button
                size="sm"
                variant="secondary"
                label={`把${WEEKDAY_LABEL[Number(tplFocus)] || '周一'}套用到工作日`}
                onClick={copyFocusTemplateToWeekdays}
              />
              <Button
                size="sm"
                variant="ghost"
                label="清空模板"
                onClick={() => {
                  setTplDraft([]);
                  setTplDirty(true);
                }}
              />
            </Stack>
          </Stack>
          <AvailabilityWeekEditor
            rules={tplDraft}
            fullDay={fullDay}
            onColumnInteract={setTplFocus}
            onChange={(next) => {
              setTplDraft(next);
              setTplDirty(true);
            }}
          />
          {tplDraft.length === 0 ? (
            <Text type="supporting">
              还没有每周重复。不加模板时，只有「按周勾选」里单独保存过的日期可约。
            </Text>
          ) : (
            <Text type="supporting">
              {tplDraft
                .map(
                  (rule) =>
                    `每${WEEKDAY_LABEL[Number(rule.weekday)] || rule.weekday} ${rule.startTod}–${displayEndTod(rule.endTod)}`,
                )
                .join('；')}
            </Text>
          )}
        </Stack>
      )}
    </Stack>
  );
}
