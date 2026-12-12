export type PlaybackStatus =
  | "loading"
  | "initial-delay"
  | "playing"
  | "temporarily-paused"
  | "explicitly-paused"
  | "buffering"
  | "ended";

export const INITIAL_PLAY_DELAY_MS = 0;
export const MANUAL_RESUME_DELAY_MS = 5000;
export const FRAME_INTERACTION_RESUME_DELAY_MS = 3000;

export interface PlayerScope {
  type: "year";
  year: string;
}

export interface PlayerState {
  currentIndex: number;
  status: PlaybackStatus;
  delayMs: number;
  total: number;
  hasNextYear: boolean;
  bufferTargetIndex: number | null;
  resumeToken: number;
  resumeDelayMs: number | null;
  initialDelayToken: number;
  frameGestureActive: boolean;
  scope: PlayerScope;
  launchMode: "standard" | "homepage-autoplay";
  warmupPhase: import("./homepageAutoplay").HomepageWarmupPhase;
}

export type PlayerEvent =
  | { type: "YEAR_WAIT"; manual: boolean }
  | { type: "CONTINUE_YEAR"; initialIndex: number; total: number; scope: PlayerScope; hasNextYear: boolean }
  | { type: "READY" }
  | { type: "INITIAL_DELAY_COMPLETE" }
  | { type: "PLAY" }
  | { type: "PAUSE" }
  | { type: "MANUAL_NEXT" }
  | { type: "MANUAL_PREVIOUS" }
  | { type: "FRAME_GESTURE_START" }
  | { type: "FRAME_GESTURE_END" }
  | { type: "FRAME_NEXT" }
  | { type: "FRAME_PREVIOUS" }
  | { type: "TEMPORARY_RESUME" }
  | { type: "BUFFER_EMPTY"; targetIndex: number }
  | { type: "BUFFER_READY" }
  | { type: "ADVANCE" }
  | { type: "REACH_END" }
  | { type: "CHANGE_SPEED"; delayMs: number }
  | { type: "RESET"; initialIndex: number; total: number; scope: PlayerScope; delayMs?: number; reducedMotion?: boolean; hasNextYear?: boolean }
  | { type: "CLOSE" }
  | { type: "WARMUP_FRAME"; index: number; phase: import("./homepageAutoplay").HomepageWarmupPhase }
  | { type: "WARMUP_EXIT" };

export function createPlayerState({
  initialIndex,
  total,
  delayMs = 100,
  scope,
  launchMode = "standard",
  reducedMotion = false,
  hasNextYear = false
}: {
  initialIndex: number;
  total: number;
  delayMs?: number;
  scope: PlayerScope;
  launchMode?: "standard" | "homepage-autoplay";
  reducedMotion?: boolean;
  hasNextYear?: boolean;
}): PlayerState {
  const reducedHomepageAutoplay = launchMode === "homepage-autoplay" && reducedMotion;
  return {
    currentIndex: clampIndex(initialIndex, total),
    status: reducedHomepageAutoplay ? "explicitly-paused" : "loading",
    delayMs,
    total,
    hasNextYear,
    bufferTargetIndex: null,
    resumeToken: 0,
    resumeDelayMs: null,
    initialDelayToken: 0,
    frameGestureActive: false,
    scope,
    launchMode,
    warmupPhase: launchMode === "homepage-autoplay"
      ? reducedHomepageAutoplay ? "paused" : "loading-first-five"
      : "inactive"
  };
}

function clampIndex(index: number, total: number) {
  if (total <= 0) {
    return 0;
  }

  return Math.max(0, Math.min(index, total - 1));
}

function canAutoResumeAfterManual(status: PlaybackStatus) {
  return status === "initial-delay" || status === "playing" || status === "temporarily-paused" || status === "buffering";
}

function manualStep(state: PlayerState, direction: -1 | 1, resumeDelayMs: number | null): PlayerState {
  const nextIndex = clampIndex(state.currentIndex + direction, state.total);
  if (nextIndex === state.currentIndex) {
    return state;
  }

  if (!canAutoResumeAfterManual(state.status) && !(state.launchMode === "homepage-autoplay" && state.warmupPhase !== "inactive")) {
    return {
      ...state,
      currentIndex: nextIndex,
      status: "explicitly-paused",
      bufferTargetIndex: null,
      frameGestureActive: false,
      resumeDelayMs: null,
      warmupPhase: "inactive"
    };
  }

  return {
    ...state,
    currentIndex: nextIndex,
    status: "temporarily-paused",
    bufferTargetIndex: null,
    frameGestureActive: resumeDelayMs === null ? state.frameGestureActive : false,
    resumeToken: resumeDelayMs === null ? state.resumeToken : state.resumeToken + 1,
    resumeDelayMs,
    warmupPhase: "inactive"
  };
}

function frameGestureStart(state: PlayerState): PlayerState {
  if (!canAutoResumeAfterManual(state.status)) {
    return state;
  }

  return {
    ...state,
    status: "temporarily-paused",
    bufferTargetIndex: null,
    frameGestureActive: true,
    resumeDelayMs: null,
    warmupPhase: "inactive"
  };
}

function frameGestureEnd(state: PlayerState): PlayerState {
  if (state.status !== "temporarily-paused") {
    return state.frameGestureActive ? { ...state, frameGestureActive: false } : state;
  }

  return {
    ...state,
    bufferTargetIndex: null,
    frameGestureActive: false,
    resumeToken: state.resumeToken + 1,
    resumeDelayMs: FRAME_INTERACTION_RESUME_DELAY_MS
  };
}

export function playerReducer(state: PlayerState, event: PlayerEvent): PlayerState {
  switch (event.type) {
    case "YEAR_WAIT":
      return {
        ...state,
        status: event.manual
          ? canAutoResumeAfterManual(state.status) ? "temporarily-paused" : "explicitly-paused"
          : "buffering",
        bufferTargetIndex: null,
        frameGestureActive: false,
        resumeDelayMs: null,
        warmupPhase: "inactive"
      };

    case "CONTINUE_YEAR":
      return {
        ...state,
        currentIndex: clampIndex(event.initialIndex, event.total),
        total: event.total,
        scope: event.scope,
        hasNextYear: event.hasNextYear,
        status: state.status === "buffering" ? "playing" : state.status,
        bufferTargetIndex: null,
        frameGestureActive: false,
        resumeToken: state.resumeToken + 1,
        resumeDelayMs: state.status === "temporarily-paused" ? MANUAL_RESUME_DELAY_MS : null,
        warmupPhase: "inactive"
      };

    case "READY":
      if (state.status !== "loading") {
        return state;
      }

      if (state.launchMode === "homepage-autoplay") return state;

      if (!state.hasNextYear && state.currentIndex >= state.total - 1) {
        return {
          ...state,
          status: "ended",
          bufferTargetIndex: null,
          frameGestureActive: false,
          resumeDelayMs: null
        };
      }

      return {
        ...state,
        // Start immediately when the first frame is ready, with no fixed countdown.
        status: "playing",
        initialDelayToken: state.initialDelayToken + 1,
        bufferTargetIndex: null,
        frameGestureActive: false,
        resumeDelayMs: null
      };

    case "INITIAL_DELAY_COMPLETE":
      if (state.status !== "initial-delay") {
        return state;
      }

      if (!state.hasNextYear && state.currentIndex >= state.total - 1) {
        return {
          ...state,
          status: "ended",
          bufferTargetIndex: null,
          frameGestureActive: false,
          resumeDelayMs: null
        };
      }

      return {
        ...state,
        status: "playing",
        bufferTargetIndex: null,
        frameGestureActive: false,
        resumeDelayMs: null
      };

    case "PLAY":
      if (!state.hasNextYear && state.currentIndex >= state.total - 1) {
        return {
          ...state,
          currentIndex: 0,
          status: state.total > 1 ? "playing" : "ended",
          bufferTargetIndex: null,
          frameGestureActive: false,
          resumeDelayMs: null
        };
      }

      return {
        ...state,
        status: "playing",
        bufferTargetIndex: null,
        frameGestureActive: false,
        resumeDelayMs: null
      };

    case "PAUSE":
      return {
        ...state,
        status: "explicitly-paused",
        bufferTargetIndex: null,
        frameGestureActive: false,
        resumeDelayMs: null,
        warmupPhase: state.warmupPhase === "inactive" ? "inactive" : "paused"
      };

    case "MANUAL_NEXT":
      return manualStep(state, 1, MANUAL_RESUME_DELAY_MS);

    case "MANUAL_PREVIOUS":
      return manualStep(state, -1, MANUAL_RESUME_DELAY_MS);

    case "FRAME_GESTURE_START":
      return frameGestureStart(state);

    case "FRAME_GESTURE_END":
      return frameGestureEnd(state);

    case "FRAME_NEXT":
      return manualStep(state, 1, state.frameGestureActive ? null : FRAME_INTERACTION_RESUME_DELAY_MS);

    case "FRAME_PREVIOUS":
      return manualStep(state, -1, state.frameGestureActive ? null : FRAME_INTERACTION_RESUME_DELAY_MS);

    case "TEMPORARY_RESUME":
      if (state.status !== "temporarily-paused") {
        return state;
      }

      if (!state.hasNextYear && state.currentIndex >= state.total - 1) {
        return {
          ...state,
          status: "ended",
          bufferTargetIndex: null,
          frameGestureActive: false,
          resumeDelayMs: null
        };
      }

      return {
        ...state,
        status: "playing",
        bufferTargetIndex: null,
        frameGestureActive: false,
        resumeDelayMs: null,
        warmupPhase: "steady-forward"
      };

    case "BUFFER_EMPTY":
      if (state.status !== "playing") {
        return state;
      }

      return {
        ...state,
        status: "buffering",
        bufferTargetIndex: clampIndex(event.targetIndex, state.total),
        frameGestureActive: false,
        resumeDelayMs: null
      };

    case "BUFFER_READY":
      if (state.status !== "buffering" || state.bufferTargetIndex === null) {
        return state;
      }

      return {
        ...state,
        currentIndex: state.bufferTargetIndex,
        status: !state.hasNextYear && state.bufferTargetIndex >= state.total - 1 ? "ended" : "playing",
        bufferTargetIndex: null,
        frameGestureActive: false,
        resumeDelayMs: null
      };

    case "ADVANCE": {
      const nextIndex = state.currentIndex + 1;
      if (nextIndex >= state.total) {
        return {
          ...state,
          status: "ended",
          bufferTargetIndex: null,
          frameGestureActive: false,
          resumeDelayMs: null
        };
      }

      return {
        ...state,
        currentIndex: nextIndex,
        status: !state.hasNextYear && nextIndex >= state.total - 1 ? "ended" : state.status,
        bufferTargetIndex: null,
        frameGestureActive: false,
        resumeDelayMs: !state.hasNextYear && nextIndex >= state.total - 1 ? null : state.resumeDelayMs
      };
    }

    case "REACH_END":
      return {
        ...state,
        currentIndex: Math.max(0, state.total - 1),
        status: "ended",
        bufferTargetIndex: null,
        frameGestureActive: false,
        resumeDelayMs: null
      };

    case "CHANGE_SPEED":
      return {
        ...state,
        delayMs: event.delayMs
      };

    case "RESET":
      return createPlayerState({
        initialIndex: event.initialIndex,
        total: event.total,
        delayMs: event.delayMs ?? state.delayMs,
        scope: event.scope,
        launchMode: state.launchMode,
        reducedMotion: event.reducedMotion,
        hasNextYear: event.hasNextYear
      });

    case "WARMUP_FRAME":
      if (state.launchMode !== "homepage-autoplay" || state.warmupPhase === "inactive" || state.warmupPhase === "paused") return state;
      return {
        ...state,
        currentIndex: clampIndex(event.index, state.total),
        status: event.phase === "loading-first-five" || event.phase === "loading-next-ten" ? "loading" : "playing",
        warmupPhase: event.phase,
        bufferTargetIndex: null
      };

    case "WARMUP_EXIT":
      return { ...state, warmupPhase: "inactive" };

    case "CLOSE":
      return {
        ...state,
        status: "explicitly-paused",
        bufferTargetIndex: null,
        frameGestureActive: false,
        resumeDelayMs: null,
        warmupPhase: "inactive"
      };

    default:
      return state;
  }
}
