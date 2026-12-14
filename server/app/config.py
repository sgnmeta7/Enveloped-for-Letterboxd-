import os
from dataclasses import dataclass, field

MAX_CACHE_DAYS = 150
MISS_CACHE_DAYS = 7


def _origins() -> list[str]:
    raw = os.getenv("ALLOWED_ORIGINS", "http://localhost:5173")
    return [o.strip().rstrip("/") for o in raw.split(",") if o.strip()]


@dataclass
class Settings:
    tmdb_api_key: str = field(default_factory=lambda: os.getenv("TMDB_API_KEY", ""))
    allowed_origins: list[str] = field(default_factory=_origins)
    cache_path: str = field(default_factory=lambda: os.getenv("CACHE_PATH", "tmdb_cache.sqlite"))
    films_per_minute: int = field(default_factory=lambda: int(os.getenv("FILMS_PER_MINUTE", "3000")))
