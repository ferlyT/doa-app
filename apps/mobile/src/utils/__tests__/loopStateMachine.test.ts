import { describe, expect, it } from 'vitest';
import { stepLoopState } from '../loopStateMachine';

describe('loopStateMachine', () => {
  it('replays current segment until repeatTarget is reached', () => {
    const res = stepLoopState({
      segmentIndex: 0,
      totalSegments: 3,
      currentLoop: 2,
      repeatTarget: 5,
      autoAdvance: true,
    });
    expect(res.action).toBe('replay_segment');
    expect(res.nextState.currentLoop).toBe(3);
    expect(res.nextState.segmentIndex).toBe(0);
  });

  it('advances to next segment when repeatTarget is reached and autoAdvance is true', () => {
    const res = stepLoopState({
      segmentIndex: 0,
      totalSegments: 3,
      currentLoop: 5,
      repeatTarget: 5,
      autoAdvance: true,
    });
    expect(res.action).toBe('advance_segment');
    expect(res.nextState.segmentIndex).toBe(1);
    expect(res.nextState.currentLoop).toBe(1);
  });

  it('returns finished on last segment when repeatTarget is reached', () => {
    const res = stepLoopState({
      segmentIndex: 2,
      totalSegments: 3,
      currentLoop: 3,
      repeatTarget: 3,
      autoAdvance: true,
    });
    expect(res.action).toBe('finished');
  });

  it('never finishes when repeatTarget is infinite', () => {
    const res = stepLoopState({
      segmentIndex: 2,
      totalSegments: 3,
      currentLoop: 99,
      repeatTarget: 'infinite',
      autoAdvance: true,
    });
    expect(res.action).toBe('replay_segment');
    expect(res.nextState.currentLoop).toBe(100);
  });
});
