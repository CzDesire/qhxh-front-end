import type { RowsResult, SprintTaskDto } from '@qhxh/types';

const tasks: SprintTaskDto[] = [];

export function listMockSprintTasks(status?: string): RowsResult<SprintTaskDto> {
  let rows = [...tasks];
  if (status) {
    rows = rows.filter((t) => t.status === status);
  } else {
    rows = rows.filter((t) => t.status !== 'cancelled');
  }
  return { rows, total: rows.length };
}

export function getMockSprintTask(id: number): SprintTaskDto {
  const t = tasks.find((x) => x.id === id);
  if (!t) throw new Error('任务不存在');
  return t;
}

export function claimMockSprintTask(id: number): SprintTaskDto {
  const t = getMockSprintTask(id);
  if (t.status === 'pending_teacher') t.status = 'in_progress';
  return t;
}

export function answerMockSprintTask(
  id: number,
  payload: {
    remark?: string;
    files: { fileName: string; fileSize: number; contentType: string }[];
  },
): SprintTaskDto {
  const t = getMockSprintTask(id);
  const version = (t.currentAnswerVersion ?? 0) + 1;
  const answeredAt = new Date().toISOString().slice(0, 19).replace('T', ' ');
  const answer = {
    version,
    remark: payload.remark,
    answeredAt,
    files: payload.files.map((f, i) => ({
      id: Date.now() + i,
      fileName: f.fileName,
      fileSize: f.fileSize,
      contentType: f.contentType,
    })),
  };
  t.status = 'answered';
  t.currentAnswerVersion = version;
  t.currentAnswer = answer;
  t.answerHistory = [...(t.answerHistory ?? []), answer];
  t.updatedAt = answeredAt;
  return t;
}
