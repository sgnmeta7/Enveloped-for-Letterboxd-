import asyncio
import time
from collections import deque
from contextlib import asynccontextmanager

import httpx
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from .cache import FilmCache
from .config import Settings
from .itunes import ItunesError, find_track
from .tmdb import TmdbClient, TmdbError

BATCH_LIMIT = 50


class FilmQuery(BaseModel):
    name: str = Field(min_length=1, max_length=300)
    year: int | None = Field(default=None, ge=1870, le=2100)

    @property
    def key(self) -> str:
        return f"{self.name}|{self.year or ''}"


class FilmsRequest(BaseModel):
    films: list[FilmQuery] = Field(min_length=1, max_length=BATCH_LIMIT)


class MusicRequest(FilmQuery):
    pass


class RateLimiter:

    def __init__(self, per_minute: int):
        self.per_minute = per_minute
        self._hits: dict[str, deque[tuple[float, int]]] = {}

    def allow(self, visitor: str, count: int, now: float | None = None) -> bool:
        now = now or time.monotonic()
        if len(self._hits) > 5000:
            self._hits = {k: v for k, v in self._hits.items() if v and now - v[-1][0] < 60}
        window = self._hits.setdefault(visitor, deque())
        while window and now - window[0][0] >= 60:
            window.popleft()
        if sum(n for _, n in window) + count > self.per_minute:
            return False
        window.append((now, count))
        return True


def create_app(settings: Settings | None = None, transport: httpx.AsyncBaseTransport | None = None) -> FastAPI:
    settings = settings or Settings()
    limiter = RateLimiter(settings.films_per_minute)

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        app.state.cache = FilmCache(settings.cache_path)
        async with httpx.AsyncClient(timeout=10, transport=transport) as client:
            app.state.tmdb = TmdbClient(settings.tmdb_api_key, client)
            app.state.http = client
            yield

    app = FastAPI(title="Letterboxd Enveloped lookup", lifespan=lifespan, docs_url=None, redoc_url=None)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.allowed_origins,
        allow_methods=["POST"],
        allow_headers=["Content-Type"],
    )

    @app.get("/health")
    async def health():
        return {"ok": True, "tmdbConfigured": bool(settings.tmdb_api_key)}

    def check(request: Request, count: int) -> None:
        origin = request.headers.get("origin")
        if origin and origin not in settings.allowed_origins:
            raise HTTPException(403, "Origin not allowed")
        visitor = request.headers.get("x-real-ip") or (request.client.host if request.client else "?")
        if not limiter.allow(visitor, count):
            raise HTTPException(429, "Too many requests, try again in a minute")

    @app.post("/api/music")
    async def music(body: MusicRequest, request: Request):
        check(request, 1)
        cache: FilmCache = request.app.state.cache
        key = f"music:{body.key}"
        hit, track = cache.get(key)
        if not hit:
            try:
                track = await find_track(request.app.state.http, body.name, body.year)
            except ItunesError:
                return {"track": None}
            cache.put(key, track)
        return {"track": track}

    @app.post("/api/films")
    async def films(body: FilmsRequest, request: Request):
        if not settings.tmdb_api_key:
            raise HTTPException(503, "Film lookup is not configured")
        check(request, len(body.films))

        cache: FilmCache = request.app.state.cache
        tmdb: TmdbClient = request.app.state.tmdb
        failed = 0

        async def resolve(query: FilmQuery) -> dict | None:
            nonlocal failed
            hit, data = cache.get(query.key)
            if hit:
                return data
            try:
                data = await tmdb.lookup(query.name, query.year)
            except TmdbError:
                failed += 1
                return None
            cache.put(query.key, data)
            return data

        results = await asyncio.gather(*(resolve(q) for q in body.films))
        return {"results": results, "failed": failed}

    return app


app = create_app()
