import json
import logging
import uuid

from redis.asyncio import Redis

from app.config import settings

logger = logging.getLogger(__name__)

_redis: Redis | None = None


async def get_redis() -> Redis | None:
    global _redis
    if _redis is None:
        try:
            _redis = Redis.from_url(settings.redis_url, decode_responses=True)
            await _redis.ping()
        except Exception as e:
            logger.warning("Redis not available, caching disabled: %s", e)
            _redis = None
    return _redis


async def get_cached_questions(
    topic_id: uuid.UUID, difficulty: str, question_type: str
) -> list[dict] | None:
    redis = await get_redis()
    if redis is None:
        return None

    key = f"questions:{topic_id}:{difficulty}:{question_type}"
    try:
        data = await redis.get(key)
        if data:
            logger.info("Cache hit for %s", key)
            return json.loads(data)
    except Exception as e:
        logger.warning("Cache read error: %s", e)

    return None


async def cache_questions(
    topic_id: uuid.UUID,
    difficulty: str,
    question_type: str,
    questions: list[dict],
    ttl: int = 86400,
) -> None:
    redis = await get_redis()
    if redis is None:
        return

    key = f"questions:{topic_id}:{difficulty}:{question_type}"
    try:
        await redis.set(key, json.dumps(questions), ex=ttl)
        logger.info("Cached %d questions at %s", len(questions), key)
    except Exception as e:
        logger.warning("Cache write error: %s", e)


async def invalidate_question_cache(
    topic_id: uuid.UUID, difficulty: str | None = None, question_type: str | None = None
) -> None:
    redis = await get_redis()
    if redis is None:
        return

    pattern = f"questions:{topic_id}"
    if difficulty:
        pattern += f":{difficulty}"
    else:
        pattern += ":*"
    if question_type:
        pattern += f":{question_type}"
    else:
        pattern += ":*" if difficulty else ""

    try:
        async for key in redis.scan_iter(match=pattern):
            await redis.delete(key)
    except Exception as e:
        logger.warning("Cache invalidation error: %s", e)
