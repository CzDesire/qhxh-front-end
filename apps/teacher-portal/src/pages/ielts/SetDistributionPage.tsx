import { useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { BusinessError } from '@qhxh/api';
import {
  Button,
  EmptyState,
  Grid,
  Selector,
  Stack,
  StatCard,
  Table,
  Text,
  Thinking,
} from '@qhxh/ui';
import type { TableColumn } from '@astryxdesign/core';
import { proportional } from '@astryxdesign/core';
import { PageHeader } from '../../features/teacher/components/PageHeader';
import {
  useAvailableExamSets,
  useTeacherDistribution,
} from '../../features/teacher/hooks/useTeacherIelts';
import type { TeacherDistributionBelow6 } from '../../features/teacher/api/ieltsExamApi';
import { distributionBandText, ieltsSkillLabel } from '../../features/teacher/utils/ieltsExam';

type Row = TeacherDistributionBelow6 & Record<string, unknown>;

const BELOW6_COLUMNS: TableColumn<Row>[] = [
  {
    key: 'studentName',
    header: '学员',
    width: proportional(1.4),
    renderCell: (row) => row.studentName || row.studentId,
  },
  {
    key: 'skill',
    header: '科目',
    width: proportional(1),
    renderCell: (row) => ieltsSkillLabel(row.skill),
  },
  {
    key: 'band',
    header: 'Band',
    width: proportional(0.6),
    renderCell: (row) => distributionBandText(row.band),
  },
];

function distributionErrorTitle(error: unknown): string {
  if (error instanceof BusinessError) {
    if (error.code === 403) return '未绑定学员';
    if (error.code === 404) return '套题不存在';
  }
  return '加载失败';
}

export default function SetDistributionPage() {
  const navigate = useNavigate();
  const { setId: routeSetId } = useParams<{ setId: string }>();
  const setId = routeSetId?.trim() || undefined;

  const sets = useAvailableExamSets();
  const distribution = useTeacherDistribution(setId);

  const setOptions = useMemo(
    () =>
      (sets.data ?? []).map((set) => ({
        value: set.setId,
        label: [set.title, set.date].filter(Boolean).join(' · '),
      })),
    [sets.data],
  );

  const currentSet = setOptions.find((option) => option.value === setId);
  const data = distribution.data;

  return (
    <Stack gap={6} padding={0}>
      <PageHeader
        title="班级对照"
        description={
          currentSet
            ? `${currentSet.label} · 只读班级分布`
            : '只读查看已绑定学员在某一套题的平均分、低于 6.0 的科目和未交卷名单'
        }
      />

      <Selector
        label="套题"
        options={setOptions}
        value={currentSet ? currentSet.value : undefined}
        placeholder="请选择套题"
        isDisabled={sets.isLoading || setOptions.length === 0}
        description={
          sets.isLoading
            ? '正在加载可用套题…'
            : sets.error
              ? '可用套题加载失败，可直接使用链接中的套题 ID'
              : setOptions.length === 0
                ? '暂无可选套题，只列出已就绪或可复核的套题'
                : setId && !currentSet
                  ? '当前套题不在可展示范围，仍可查看已有分布'
                  : '只列出已就绪或可复核的套题'
        }
        onChange={(value) => navigate(`/ielts-distribution/${encodeURIComponent(value)}`)}
      />

      {!setId ? (
        sets.isLoading ? (
          <Thinking variant="page" />
        ) : sets.error ? (
          <Stack gap={3}>
            <EmptyState title="无法加载套题" description="请稍后重试" />
            <Button label="重试" variant="secondary" onClick={() => void sets.refetch()} />
          </Stack>
        ) : setOptions.length === 0 ? (
          <EmptyState title="暂无可选套题" description="只有已就绪或可复核的套题会出现在这里。" />
        ) : (
          <EmptyState title="请选择套题" description="选择套题后查看班级分布。" />
        )
      ) : distribution.isLoading ? (
        <Thinking variant="page" />
      ) : distribution.error ? (
        <Stack gap={3}>
          <EmptyState
            title={distributionErrorTitle(distribution.error)}
            description={
              distribution.error instanceof BusinessError
                ? distribution.error.message
                : '请稍后重试'
            }
          />
          <Button label="重试" variant="secondary" onClick={() => void distribution.refetch()} />
        </Stack>
      ) : data ? (
        <>
          <Stack gap={2}>
            <Text type="body" weight="semibold">
              已绑定学员 {data.studentCount} 人
            </Text>
            <Grid columns={4} gap={4}>
              <StatCard title="听力平均" value={distributionBandText(data.mean.listening)} />
              <StatCard title="阅读平均" value={distributionBandText(data.mean.reading)} />
              <StatCard title="写作平均" value={distributionBandText(data.mean.writing)} />
              <StatCard title="口语平均" value={distributionBandText(data.mean.speaking)} />
            </Grid>
            <Text type="supporting" color="secondary">
              平均分由服务端计算；暂无数据的科目显示为「—」。
            </Text>
          </Stack>

          <Stack gap={2}>
            <Text type="large" as="h2">
              低于 6.0 的科目
            </Text>
            <div
              className="qhxh-table-frame"
              style={{
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--color-background-surface)',
              }}
            >
              <Table<Row>
                data={data.below6 as Row[]}
                columns={BELOW6_COLUMNS}
                idKey={(row) => `${row.studentId}:${row.skill}`}
                emptyState={<EmptyState title="暂无低于 6.0 的科目" isCompact />}
              />
            </div>
          </Stack>

          <Stack gap={2}>
            <Text type="large" as="h2">
              未交卷学员
            </Text>
            {data.notSubmitted.length === 0 ? (
              <EmptyState title="全部学员已交卷" isCompact />
            ) : (
              <Stack gap={1}>
                {data.notSubmitted.map((student) => (
                  <Stack
                    key={student.studentId}
                    direction="horizontal"
                    gap={3}
                    vAlign="center"
                    justify="between"
                    padding={2}
                    style={{ borderBottom: '1px solid var(--color-border)' }}
                  >
                    <Stack gap={0.5}>
                      <Text type="body" weight="semibold">
                        {student.studentName || student.studentId}
                      </Text>
                      {student.studentName ? (
                        <Text type="supporting" color="secondary">
                          学员 ID {student.studentId}
                        </Text>
                      ) : null}
                    </Stack>
                    <Button
                      label="查看雅思记录"
                      size="sm"
                      variant="secondary"
                      onClick={() => navigate(`/progress/${student.studentId}/ielts`)}
                    />
                  </Stack>
                ))}
              </Stack>
            )}
          </Stack>

          <Text type="supporting" color="secondary">
            本页只读，分数与 band 均来自服务端，不做排名或换算。
          </Text>
        </>
      ) : null}
    </Stack>
  );
}
