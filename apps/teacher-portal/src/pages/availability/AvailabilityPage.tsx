import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Banner, Button, Card, Stack, TabList, Text } from '@qhxh/ui';
import { Tab } from '@astryxdesign/core';
import { Check, ChevronLeft, ChevronRight, Save } from 'lucide-react';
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
const WEEK_DAYS = [1, 2, 3, 4, 5, 6, 7].map((day) => WEEKDAY_LABEL[day]);

function normalizeRules(rules: TeacherAvailRuleDto[]): TeacherAvailRuleDto[] {
  return rules.map((r) => ({
    ...r,
    weekday: Number(r.weekday),
    startTod: normalizeTod(r.startTod),
    endTod: normalizeTod(r.endTod),
  }));
}

function slotStats(slots?: Set<number>) {
  const total = slots?.size ?? 0;
  return {
    hours: total / 2,
    segments: slotIndexesToWindows(1, slots || []).length,
  };
}

function compactHours(hours: number) {
  if (hours === 0) return '—';
  return Number.isInteger(hours) ? `${hours}h` : `${hours.toFixed(1)}h`;
}

function fullHours(hours: number) {
  if (hours === 0) return '0';
  return Number.isInteger(hours) ? String(hours) : hours.toFixed(1);
}

function isoWeekNumber(date: Date) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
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

interface AvailabilitySummaryProps {
  values: SlotMap;
  keys: string[];
  labels: string[];
  focusKey: string | null;
  actions?: ReactNode;
  emptyHint: string;
}

function AvailabilitySummary({
  values,
  keys,
  labels,
  focusKey,
  actions,
  emptyHint,
}: AvailabilitySummaryProps) {
  const stats = keys.reduce(
    (acc, key) => {
      const day = slotStats(values[key]);
      if (day.hours > 0) {
        acc.hours += day.hours;
        acc.days += 1;
        acc.segments += day.segments;
      }
      return acc;
    },
    { hours: 0, days: 0, segments: 0 },
  );

  return (
    <Card padding={4}>
      <Stack gap={3}>
        <Stack
          direction="horizontal"
          justify="between"
          vAlign="center"
          style={{ flexWrap: 'wrap' }}
          gap={3}
        >
          <Stack gap={1}>
            <Text type="large">
              <span style={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                {fullHours(stats.hours)}
              </span>{' '}
              小时可约
            </Text>
            <Text type="supporting">
              {stats.hours === 0
                ? emptyHint
                : `${stats.days} 天有可约时段 · 共 ${stats.segments} 段`}
            </Text>
          </Stack>
          {actions}
        </Stack>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(92px, 1fr))',
            gap: 8,
          }}
        >
          {keys.map((key, index) => {
            const day = slotStats(values[key]);
            const active = focusKey === key;
            return (
              <div
                key={key}
                style={{
                  minWidth: 0,
                  padding: '8px 10px',
                  borderRadius: 'var(--radius-element)',
                  border: `1px solid ${
                    active ? 'var(--color-border-emphasized)' : 'var(--color-border)'
                  }`,
                  background: active
                    ? 'var(--color-background-muted)'
                    : 'var(--color-background-surface)',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'baseline',
                    justifyContent: 'space-between',
                    gap: 6,
                  }}
                >
                  <span style={{ fontSize: 11, color: 'var(--color-text-secondary)' }}>
                    {labels[index]}
                  </span>
                  <span
                    style={{
                      fontSize: 13,
                      fontWeight: 600,
                      fontVariantNumeric: 'tabular-nums',
                      color:
                        day.hours > 0 ? 'var(--color-text-primary)' : 'var(--color-text-disabled)',
                    }}
                  >
                    {compactHours(day.hours)}
                  </span>
                </div>
                <div
                  aria-hidden="true"
                  style={{
                    marginTop: 6,
                    height: 3,
                    borderRadius: 2,
                    background: 'var(--color-gray-100)',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      width: `${Math.min(100, (day.hours / 24) * 100)}%`,
                      height: '100%',
                      borderRadius: 2,
                      background: active ? 'var(--color-gray-1000)' : 'var(--color-gray-700)',
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </Stack>
    </Card>
  );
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
  const weekLabels = useMemo(() => dates.map((d) => WEEKDAY_LABEL[weekdayOf(d)]), [dates]);
  const range = useMemo(() => ({ from: formatYmd(dates[0]), to: formatYmd(dates[6]) }), [dates]);

  const mine = useAvailability(range);
  const preview = useAvailabilityPreview(range);
  const { saveDays, saveRules, clearDays } = useAvailabilityMutations();

  const rules = useMemo(() => normalizeRules(mine.data?.rules || []), [mine.data]);
  const exceptions = useMemo(() => mine.data?.exceptions || [], [mine.data]);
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

  const columns = useMemo(
    () =>
      dates.map((date) => {
        const ymd = formatYmd(date);
        const weekday = weekdayOf(date);
        const stats = slotStats(draft[ymd]);
        return {
          key: ymd,
          title: WEEKDAY_LABEL[weekday],
          subtitle: `${date.getMonth() + 1}月${date.getDate()}日`,
          hint: hasDayOverride(ymd, exceptions) ? '单独设置' : undefined,
          today: sameDay(date, today),
          weekend: weekday >= 6,
          hours: stats.hours,
          summary:
            stats.hours > 0 ? `${compactHours(stats.hours)} · ${stats.segments} 段` : '未设置',
        };
      }),
    [dates, draft, exceptions, today],
  );

  const weekTitle = `${dates[0].getMonth() + 1}月${dates[0].getDate()}日 – ${dates[6].getMonth() + 1}月${dates[6].getDate()}日`;
  const weekSubtitle = `${dates[0].getFullYear()} 年 · 第 ${isoWeekNumber(dates[0])} 周`;
  const isCurrentWeek = sameDay(dates[0], weekDates(today)[0]);
  const focusDate = dates.find((date) => formatYmd(date) === focusKey) || dates[0];
  const focusWeekday = weekdayOf(focusDate);

  const tplValues = useMemo(() => {
    const next: SlotMap = {};
    for (let weekday = 1; weekday <= 7; weekday++) {
      next[String(weekday)] = windowsToSlotIndexes(
        tplDraft
          .filter((rule) => Number(rule.weekday) === weekday)
          .map((rule) => ({ startTod: rule.startTod, endTod: rule.endTod })),
      );
    }
    return next;
  }, [tplDraft]);

  const tplRuleText = tplDraft
    .map(
      (rule) =>
        `每${WEEKDAY_LABEL[Number(rule.weekday)] || rule.weekday} ${rule.startTod}–${displayEndTod(rule.endTod)}`,
    )
    .join('；');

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
        description="设置每周可约时段。在日历上拖选即可，一次可跨多天。"
        extra={
          view === 'week' ? (
            <Button
              icon={weekDirty ? <Save size={16} /> : <Check size={16} />}
              label={
                saveDays.isPending
                  ? '保存中…'
                  : weekDirty
                    ? `保存本周（${dirtyDates.length} 天）`
                    : '已保存'
              }
              variant={weekDirty ? 'primary' : 'secondary'}
              isDisabled={!weekDirty || saveDays.isPending}
              isLoading={saveDays.isPending}
              onClick={handleSaveWeek}
            />
          ) : (
            <Button
              icon={tplDirty ? <Save size={16} /> : <Check size={16} />}
              label={saveRules.isPending ? '保存中…' : tplDirty ? '保存每周重复' : '已保存'}
              variant={tplDirty ? 'primary' : 'secondary'}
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
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 2,
                  padding: 2,
                  border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius-element)',
                  background: 'var(--color-background-surface)',
                }}
              >
                <Button
                  label="上一周"
                  size="sm"
                  variant="ghost"
                  isIconOnly
                  icon={<ChevronLeft size={16} />}
                  onClick={() => goWeek(-1)}
                />
                <div style={{ minWidth: 186, padding: '0 10px', textAlign: 'center' }}>
                  <div
                    style={{
                      fontSize: 15,
                      fontWeight: 600,
                      letterSpacing: '-0.01em',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {weekTitle}
                  </div>
                  <div
                    style={{
                      marginTop: 1,
                      fontSize: 10,
                      color: 'var(--color-text-secondary)',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {weekSubtitle}
                  </div>
                </div>
                <Button
                  label="下一周"
                  size="sm"
                  variant="ghost"
                  isIconOnly
                  icon={<ChevronRight size={16} />}
                  onClick={() => goWeek(1)}
                />
              </div>
              <Button
                size="sm"
                variant={isCurrentWeek ? 'ghost' : 'secondary'}
                label="本周"
                isDisabled={isCurrentWeek}
                onClick={() => {
                  if (!confirmDiscard(weekDirty)) return;
                  setWeekAnchor(today);
                }}
              />
            </Stack>

            <Stack direction="horizontal" gap={2} vAlign="center" style={{ flexWrap: 'wrap' }}>
              <Text type="supporting" style={{ marginRight: 2 }}>
                快速填充
              </Text>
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
              <span
                aria-hidden="true"
                style={{
                  width: 1,
                  height: 18,
                  background: 'var(--color-border)',
                  margin: '0 4px',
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
            activeKey={focusKey}
          />

          <AvailabilitySummary
            values={draft}
            keys={weekKeys}
            labels={weekLabels}
            focusKey={focusKey}
            emptyHint="本周尚未设置可约时段。用上方预设快速填充，或直接在日历上拖选。"
            actions={
              <Stack direction="horizontal" gap={2} style={{ flexWrap: 'wrap' }}>
                <Button
                  size="sm"
                  variant="secondary"
                  label={`把${WEEKDAY_LABEL[focusWeekday]}套用到工作日`}
                  isDisabled={!focusKey}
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
            }
          />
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
            <Stack direction="horizontal" gap={2} vAlign="center" style={{ flexWrap: 'wrap' }}>
              <Text type="supporting" style={{ marginRight: 2 }}>
                快速填充
              </Text>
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
              <span
                aria-hidden="true"
                style={{
                  width: 1,
                  height: 18,
                  background: 'var(--color-border)',
                  margin: '0 4px',
                }}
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
            activeKey={tplFocus}
            onChange={(next) => {
              setTplDraft(next);
              setTplDirty(true);
            }}
          />

          <AvailabilitySummary
            values={tplValues}
            keys={['1', '2', '3', '4', '5', '6', '7']}
            labels={WEEK_DAYS}
            focusKey={tplFocus}
            emptyHint="还没有每周重复。不加模板时，只有「按周勾选」里单独保存过的日期可约。"
            actions={
              <Button
                size="sm"
                variant="secondary"
                label={`把${WEEKDAY_LABEL[Number(tplFocus)] || '周一'}套用到工作日`}
                onClick={copyFocusTemplateToWeekdays}
              />
            }
          />

          {tplRuleText ? <Text type="supporting">{tplRuleText}</Text> : null}
        </Stack>
      )}
    </Stack>
  );
}
