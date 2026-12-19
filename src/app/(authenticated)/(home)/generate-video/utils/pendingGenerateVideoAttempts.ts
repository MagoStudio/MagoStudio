const pendingTracks = new Map<string, string>();

export const pendingGenerateVideoAttempts = {
  get(key: string) {
    const trackId = pendingTracks.get(key);
    if (trackId) return trackId;
    try {
      return window.sessionStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key: string, trackId: string) {
    pendingTracks.set(key, trackId);
    try {
      window.sessionStorage.setItem(key, trackId);
    } catch {
      // The in-memory entry still supports retries in this tab.
    }
  },
  clear(key: string) {
    pendingTracks.delete(key);
    try {
      window.sessionStorage.removeItem(key);
    } catch {
      // Storage can be unavailable even when the render succeeded.
    }
  }
};
