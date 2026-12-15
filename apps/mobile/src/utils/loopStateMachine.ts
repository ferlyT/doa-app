export type RepeatTarget = 1 | 3 | 5 | 10 | 'infinite';

export interface LoopState {
  segmentIndex: number;
  totalSegments: number;
  currentLoop: number;
  repeatTarget: RepeatTarget;
  autoAdvance: boolean;
}

export interface LoopTransition {
  nextState: LoopState;
  action: 'replay_segment' | 'advance_segment' | 'finished';
}

export function stepLoopState(state: LoopState): LoopTransition {
  const isInfinite = state.repeatTarget === 'infinite';
  if (isInfinite || state.currentLoop < state.repeatTarget) {
    return {
      action: 'replay_segment',
      nextState: {
        ...state,
        currentLoop: state.currentLoop + 1,
      },
    };
  }

  if (state.autoAdvance && state.segmentIndex + 1 < state.totalSegments) {
    return {
      action: 'advance_segment',
      nextState: {
        ...state,
        segmentIndex: state.segmentIndex + 1,
        currentLoop: 1,
      },
    };
  }

  return {
    action: 'finished',
    nextState: state,
  };
}
