import time
from collections import defaultdict, deque

from fastapi import HTTPException, Request


class RateLimiter:
    """Simple in-memory limit per client: N calls a minute and M a day.

    This protects your free AI quota from being used up by accident or by a stranger.
    It resets when the server restarts, which is fine for a single-user app.
    """

    def __init__(self, per_minute: int, per_day: int) -> None:
        self.per_minute = per_minute
        self.per_day = per_day
        self._hits: dict[str, deque[float]] = defaultdict(deque)

    def check(self, client: str, now: float | None = None) -> None:
        now = time.time() if now is None else now
        hits = self._hits[client]
        while hits and now - hits[0] > 86_400:
            hits.popleft()
        recent = sum(1 for t in hits if now - t <= 60)
        if recent >= self.per_minute:
            raise HTTPException(429, "Too many requests. Please wait a minute and try again.")
        if len(hits) >= self.per_day:
            raise HTTPException(429, "Daily limit reached. Please try again tomorrow.")
        hits.append(now)
        # Keep memory bounded if many different clients show up.
        if len(self._hits) > 5000:
            for key in [k for k, v in self._hits.items() if not v or now - v[-1] > 86_400]:
                self._hits.pop(key, None)


def client_id(request: Request) -> str:
    # The direct connection address. X-Forwarded-For is not trusted because anyone can fake it.
    return request.client.host if request.client else "unknown"
