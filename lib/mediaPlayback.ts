type PauseCallback = () => void;

const activePlayers = new Set<PauseCallback>();

/**
 * Pause any currently playing chat audio/video element before starting another.
 */
export function registerMediaPlayback(pauseSelf: PauseCallback): void {
  activePlayers.forEach((pause) => {
    if (pause !== pauseSelf) {
      pause();
    }
  });
  activePlayers.add(pauseSelf);
}

export function unregisterMediaPlayback(pauseSelf: PauseCallback): void {
  activePlayers.delete(pauseSelf);
}
