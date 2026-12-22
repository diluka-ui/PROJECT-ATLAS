"""Small in-memory sliding-window rate limiter (per key, several windows).

State lives in the process, which is fine for a single Render Free instance.
It resets when the service restarts or wakes from sleep.
"""
import threading
import time
from collections import defaultdict, deque


class RateLimiter:
    def __init__(self, rules):
        """rules: list of (max_requests, window_seconds), e.g. [(10, 3600), (30, 86400)]."""
        self.rules = [(int(n), int(w)) for n, w in rules if int(n) > 0 and int(w) > 0]
        self._hits = defaultdict(deque)
        self._lock = threading.Lock()
        self._last_sweep = 0.0

    def check(self, key, now=None):
        """Record a request if allowed. Returns (allowed, retry_after_seconds)."""
        if not self.rules:
            return True, 0
        now = time.monotonic() if now is None else now
        longest = max(w for _, w in self.rules)

        with self._lock:
            hits = self._hits[key]
            while hits and now - hits[0] >= longest:
                hits.popleft()

            retry = 0
            for limit, window in self.rules:
                recent = [t for t in hits if now - t < window]
                if len(recent) >= limit:
                    # The oldest hit in this window decides when a slot frees up.
                    retry = max(retry, int(window - (now - recent[0])) + 1)

            if retry:
                return False, retry

            hits.append(now)
            self._sweep(now, longest)
            return True, 0

    def _sweep(self, now, longest):
        # Drop idle keys now and then so memory does not grow forever.
        if now - self._last_sweep < 600:
            return
        self._last_sweep = now
        for k in [k for k, v in self._hits.items() if not v or now - v[-1] >= longest]:
            del self._hits[k]
