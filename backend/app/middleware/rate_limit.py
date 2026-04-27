import time
from collections import defaultdict

from fastapi import HTTPException, Request, status


class RateLimiter:
    def __init__(self, max_requests: int = 10, window_seconds: int = 60):
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self._requests: dict[str, list[float]] = defaultdict(list)

    def _cleanup(self, key: str) -> None:
        now = time.time()
        self._requests[key] = [
            t for t in self._requests[key] if now - t < self.window_seconds
        ]

    def check(self, key: str) -> bool:
        self._cleanup(key)
        if len(self._requests[key]) >= self.max_requests:
            return False
        self._requests[key].append(time.time())
        return True


ai_rate_limiter = RateLimiter(max_requests=10, window_seconds=60)


async def check_ai_rate_limit(request: Request) -> None:
    user_id = getattr(request.state, "user_id", "anonymous")
    if not ai_rate_limiter.check(str(user_id)):
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="AI rate limit exceeded. Please wait before generating more questions.",
        )
