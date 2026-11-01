import { CheckboxInput, Grid, TextInput } from '@qhxh/ui';
import type { ExamQuestionFields } from './questionDraft';

export function ExamQuestionFieldInputs({
  value,
  onChange,
  mode,
  showExaminerAudio = true,
}: {
  value: ExamQuestionFields;
  onChange: (partial: Partial<ExamQuestionFields>) => void;
  mode: 'objective' | 'speaking';
  /** live 口语不再使用考官音频；默认 true 保持听力/阅读/历史数据的行为不变。 */
  showExaminerAudio?: boolean;
}) {
  if (mode === 'speaking') {
    return (
      <Grid columns={showExaminerAudio ? 2 : 1} gap={3}>
        {showExaminerAudio ? (
          <TextInput
            label="考官音频 examinerAudioKey"
            value={value.examinerAudioKey}
            onChange={(next) => onChange({ examinerAudioKey: next })}
            placeholder="OSS object key，不要填签名 URL"
          />
        ) : null}
        <TextInput
          label="上限秒数 maxSeconds"
          value={value.maxSecondsText}
          onChange={(next) => onChange({ maxSecondsText: next })}
          placeholder="Part 1 / Part 3"
        />
      </Grid>
    );
  }
  return (
    <Grid columns={2} gap={3}>
      <CheckboxInput
        label="例题 example（不计分）"
        value={value.example}
        onChange={(next) => onChange({ example: next })}
      />
      <TextInput
        label="定位句 locator"
        value={value.locator}
        onChange={(next) => onChange({ locator: next })}
      />
      <TextInput
        label="最多选项 maxSelect"
        value={value.maxSelectText}
        onChange={(next) => onChange({ maxSelectText: next })}
        placeholder="多选时填写，空则不写"
      />
      <TextInput
        label="地图模式 mapMode"
        value={value.mapMode}
        onChange={(next) => onChange({ mapMode: next })}
      />
    </Grid>
  );
}
