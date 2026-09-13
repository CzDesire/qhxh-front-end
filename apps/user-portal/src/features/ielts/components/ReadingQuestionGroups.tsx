import { Stack, Text, TextInput } from '@qhxh/ui';
import type { IeltsQuestionGroup, QuestionDto, QuestionOption } from '@qhxh/types';

interface ReadingQuestionGroupsProps {
  groups: IeltsQuestionGroup[];
  questions: QuestionDto[];
  answers: Record<string | number, unknown>;
  currentId?: number | null;
  onChange: (questionId: number, value: unknown) => void;
  onSelect: (questionId: number) => void;
}

function questionsOfGroup(group: IeltsQuestionGroup, questions: QuestionDto[]): QuestionDto[] {
  if (group.questionIds?.length) {
    const set = new Set(group.questionIds);
    return questions.filter((q) => set.has(q.id));
  }
  const from = group.from ?? 0;
  const to = group.to ?? 0;
  if (from && to) {
    return questions.filter((q) => {
      const n = q.qNo ?? q.sortOrder ?? 0;
      return n >= from && n <= to;
    });
  }
  return [];
}

export function ReadingQuestionGroups({
  groups,
  questions,
  answers,
  currentId,
  onChange,
  onSelect,
}: ReadingQuestionGroupsProps) {
  return (
    <Stack gap={6}>
      {groups.map((group, gi) => {
        const rows = questionsOfGroup(group, questions);
        if (!rows.length) return null;
        return (
          <section key={`${group.title || 'g'}-${gi}`} className="exam-qgroup">
            {group.title ? <h3 className="exam-qgroup__title">{group.title}</h3> : null}
            {group.instruction ? <Instruction text={group.instruction} /> : null}
            <Stack gap={3}>
              {rows.map((q) => (
                <QuestionRow
                  key={q.id}
                  question={q}
                  group={group}
                  answer={answers[q.id] ?? answers[String(q.id)]}
                  current={q.id === currentId}
                  onChange={(value) => onChange(q.id, value)}
                  onSelect={() => onSelect(q.id)}
                />
              ))}
            </Stack>
          </section>
        );
      })}
    </Stack>
  );
}

function Instruction({ text }: { text: string }) {
  const parts = text.split(/(NO MORE THAN [A-Z0-9 /]+?(?:WORDS|WORD)(?: AND\/OR A NUMBER)?)/gi);
  return (
    <p className="exam-qgroup__instruction">
      {parts.map((part, i) =>
        /NO MORE THAN/i.test(part) ? (
          <strong key={i} className="exam-qgroup__limit">
            {part}
          </strong>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </p>
  );
}

function QuestionRow({
  question,
  group,
  answer,
  current,
  onChange,
  onSelect,
}: {
  question: QuestionDto;
  group: IeltsQuestionGroup;
  answer: unknown;
  current: boolean;
  onChange: (value: unknown) => void;
  onSelect: () => void;
}) {
  const qNo = question.qNo ?? question.sortOrder ?? question.id;
  const options = optionsOf(question, group);
  const type = question.type;

  return (
    <div
      id={`reading-q-${question.id}`}
      className={`exam-qrow${current ? ' is-current' : ''}`}
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onSelect();
        }
      }}
    >
      <div className="exam-qrow__no">{qNo}</div>
      <div className="exam-qrow__body">
        {type === 'matching' && options.length ? (
          <div className="exam-qrow__match">
            <select
              className="exam-qrow__select"
              aria-label={`Question ${qNo}`}
              value={typeof answer === 'string' ? answer : ''}
              onChange={(e) => onChange(e.target.value)}
            >
              <option value="">Select</option>
              {options.map((opt) => (
                <option key={opt.key} value={opt.key}>
                  {opt.label && opt.label !== opt.key ? `${opt.key} ${opt.label}` : opt.key}
                </option>
              ))}
            </select>
            {question.content.text ? <Text type="body">{question.content.text}</Text> : null}
          </div>
        ) : question.content.text ? (
          <Text type="body" style={{ marginBottom: 8 }}>
            {question.content.text}
          </Text>
        ) : null}

        {type === 'fill_blank' ? (
          <TextInput
            label={`Question ${qNo}`}
            isLabelHidden
            value={(answer as string) || ''}
            onChange={(value) => onChange(value)}
            placeholder="请输入答案"
          />
        ) : null}

        {(type === 'single_choice' ||
          type === 'multiple_choice' ||
          (type === 'matching' && !options.length)) &&
        options.length ? (
          <Stack gap={2}>
            {options.map((opt) => {
              const isSingle = type !== 'multiple_choice';
              const selected = isSingle
                ? answer === opt.key
                : Array.isArray(answer) && answer.includes(opt.key);
              return (
                <label key={opt.key} className={`exam-qrow__opt${selected ? ' is-selected' : ''}`}>
                  <input
                    type={isSingle ? 'radio' : 'checkbox'}
                    name={`q-${question.id}`}
                    checked={Boolean(selected)}
                    onChange={() => {
                      if (isSingle) {
                        onChange(opt.key);
                        return;
                      }
                      const currentAns = Array.isArray(answer) ? answer : [];
                      onChange(
                        selected
                          ? currentAns.filter((k) => k !== opt.key)
                          : [...currentAns, opt.key],
                      );
                    }}
                  />
                  <span>
                    {opt.key}
                    {opt.label && opt.label !== opt.key ? ` ${opt.label}` : ''}
                  </span>
                </label>
              );
            })}
          </Stack>
        ) : null}
      </div>
    </div>
  );
}

function optionsOf(question: QuestionDto, group: IeltsQuestionGroup): QuestionOption[] {
  const own = question.content.options;
  if (own?.length) return own;
  return group.options || [];
}
