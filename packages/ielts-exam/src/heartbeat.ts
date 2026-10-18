import type { ExamSection } from './types';

/** Heartbeat body. `audioPositionMs` is not a field. */
export interface HeartbeatRequest {
  sessionEpoch: number;
  section: ExamSection | null;
  online: boolean;
  autoplayBlocked: boolean;
  queuePending: boolean;
}

export function heartbeatBody(input: HeartbeatRequest): HeartbeatRequest {
  return {
    sessionEpoch: input.sessionEpoch,
    section: input.section,
    online: input.online,
    autoplayBlocked: input.autoplayBlocked,
    queuePending: input.queuePending,
  };
}
