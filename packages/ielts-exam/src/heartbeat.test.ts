import { describe, expect, it } from 'vitest';
import { heartbeatBody, type HeartbeatRequest } from './heartbeat';

describe('heartbeatBody', () => {
  it('omits audio position', () => {
    const body = heartbeatBody({
      sessionEpoch: 3,
      section: 'listening',
      online: true,
      autoplayBlocked: false,
      queuePending: true,
      audioPositionMs: 12000,
    } as HeartbeatRequest & { audioPositionMs: number });
    expect(Object.keys(body).sort()).toEqual([
      'autoplayBlocked',
      'online',
      'queuePending',
      'section',
      'sessionEpoch',
    ]);
    expect(body).not.toHaveProperty('audioPositionMs');
  });
});
