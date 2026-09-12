import { useState } from 'react';
import { Card } from '@astryxdesign/core/Card';
import { Stack } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { TextArea } from '@astryxdesign/core/TextArea';
import { AudioPlayer } from './audio-player';
import { PDFViewer } from './pdf-viewer';
import type { QuestionDto } from '@qhxh/types';

interface QuestionCardProps {
  question: QuestionDto;
  answer: unknown;
  onChange: (value: unknown) => void;
  style?: React.CSSProperties;
}

export function QuestionCard({ question, answer, onChange, style }: QuestionCardProps) {
  const [hovered, setHovered] = useState<string | null>(null);

  return (
    <Card padding={4} style={style}>
      <Stack gap={4}>
        {question.content.audioUrl && <AudioPlayer src={question.content.audioUrl} />}
        {question.content.pdfUrl && <PDFViewer url={question.content.pdfUrl} />}
        {question.content.images?.map((img) => (
          <img
            key={img}
            src={img}
            alt=""
            style={{ maxWidth: '100%', borderRadius: 'var(--radius-element)' }}
          />
        ))}
        {question.content.text && !question.content.images?.length ? (
          <Text type="body">{question.content.text}</Text>
        ) : null}

        {(question.type === 'single_choice' ||
          question.type === 'multiple_choice' ||
          question.type === 'matching') &&
          question.content.options && (
            <Stack gap={2}>
              {question.content.options.map((opt) => {
                const isSingle = question.type !== 'multiple_choice';
                const selected = isSingle
                  ? answer === opt.key
                  : Array.isArray(answer) && answer.includes(opt.key);
                return (
                  <label
                    key={opt.key}
                    onMouseEnter={() => setHovered(opt.key)}
                    onMouseLeave={() => setHovered(null)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 'var(--spacing-3)',
                      padding: 'var(--spacing-3)',
                      borderRadius: 'var(--radius-element)',
                      border: '1px solid var(--color-border)',
                      backgroundColor: selected
                        ? 'var(--color-background-muted)'
                        : hovered === opt.key
                          ? 'var(--color-overlay-hover)'
                          : 'transparent',
                      cursor: 'pointer',
                      transition: 'background-color 150ms ease, border-color 150ms ease',
                    }}
                  >
                    <input
                      type={isSingle ? 'radio' : 'checkbox'}
                      name={`q-${question.id}`}
                      checked={selected}
                      onChange={() => {
                        if (isSingle) {
                          onChange(opt.key);
                        } else {
                          const current = Array.isArray(answer) ? answer : [];
                          if (selected) {
                            onChange(current.filter((k) => k !== opt.key));
                          } else {
                            onChange([...current, opt.key]);
                          }
                        }
                      }}
                      style={{
                        width: 16,
                        height: 16,
                        accentColor: 'var(--color-accent)',
                      }}
                    />
                    <Text type="label">{opt.label}</Text>
                  </label>
                );
              })}
            </Stack>
          )}

        {question.type === 'fill_blank' && (
          <TextInput
            label="答案"
            isLabelHidden
            value={(answer as string) || ''}
            onChange={(value) => onChange(value)}
            placeholder="请输入答案"
          />
        )}

        {question.type === 'essay' && (
          <TextArea
            label="作文"
            isLabelHidden
            value={(answer as string) || ''}
            onChange={(value) => onChange(value)}
            rows={6}
            placeholder="请输入作文"
          />
        )}

        {question.type === 'speaking' && (
          <TextArea
            label="口语回答要点"
            isLabelHidden
            value={(answer as string) || ''}
            onChange={(value) => onChange(value)}
            rows={4}
            placeholder="请输入口语回答要点"
          />
        )}
      </Stack>
    </Card>
  );
}
