import json
import sqlite3
import threading
import time

from .config import MAX_CACHE_DAYS, MISS_CACHE_DAYS

DAY = 86_400


class FilmCache:

    def __init__(self, path: str):
        self._lock = threading.Lock()
        self._db = sqlite3.connect(path, check_same_thread=False)
        self._db.execute(
            "CREATE TABLE IF NOT EXISTS films "
            "(key TEXT PRIMARY KEY, data TEXT, fetched_at REAL NOT NULL)"
        )
        self.purge()

    def purge(self, now: float | None = None) -> None:
        now = now or time.time()
        with self._lock, self._db:
            self._db.execute(
                "DELETE FROM films WHERE fetched_at < ? OR (data IS NULL AND fetched_at < ?)",
                (now - MAX_CACHE_DAYS * DAY, now - MISS_CACHE_DAYS * DAY),
            )

    def get(self, key: str, now: float | None = None) -> tuple[bool, dict | None]:
        now = now or time.time()
        with self._lock:
            row = self._db.execute(
                "SELECT data, fetched_at FROM films WHERE key = ?", (key,)
            ).fetchone()
        if row is None:
            return False, None
        data, fetched_at = row
        ttl = MAX_CACHE_DAYS if data else MISS_CACHE_DAYS
        if now - fetched_at > ttl * DAY:
            return False, None
        return True, json.loads(data) if data else None

    def put(self, key: str, data: dict | None, now: float | None = None) -> None:
        with self._lock, self._db:
            self._db.execute(
                "INSERT OR REPLACE INTO films (key, data, fetched_at) VALUES (?, ?, ?)",
                (key, json.dumps(data) if data else None, now or time.time()),
            )
