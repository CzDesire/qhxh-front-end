import { describe, expect, it } from 'vitest';
import { sprintStepIndex } from './sprint-status';

describe('sprintStepIndex', () => {
  it('maps status onto the three-step journey', () => {
    expect(sprintStepIndex('pending_teacher')).toBe(0);
    expect(sprintStepIndex('in_progress')).toBe(1);
    expect(sprintStepIndex('answered')).toBe(2);
    expect(sprintStepIndex('cancelled')).toBe(0);
  });
});
