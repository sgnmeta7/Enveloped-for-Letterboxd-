import asyncio
import unicodedata

import httpx

BASE = "https://api.themoviedb.org/3"


class TmdbError(Exception):
    pass


def _normalise(title: str) -> str:
    text = unicodedata.normalize("NFKD", title.casefold())
    return "".join(c for c in text if c.isalnum())


def _release_year(result: dict) -> int | None:
    date = result.get("release_date") or ""
    return int(date[:4]) if date[:4].isdigit() else None


def pick_match(results: list[dict], name: str, year: int | None) -> dict | None:
    wanted = _normalise(name)
    candidates = []
    for position, result in enumerate(results):
        found_year = _release_year(result)
        gap = abs(found_year - year) if year and found_year else 0
        if year and (found_year is None or gap > 1):
            continue
        titles = {
            _normalise(result.get("title") or ""),
            _normalise(result.get("original_title") or ""),
        }
        candidates.append((wanted not in titles, gap, position, result))
    return min(candidates, key=lambda c: c[:3])[3] if candidates else None


def to_film(details: dict) -> dict:
    credits = details.get("credits") or {}
    crew = credits.get("crew") or []

    def people(jobs: set[str]) -> list[str]:
        return list(dict.fromkeys(p["name"] for p in crew if p.get("job") in jobs))

    return {
        "tmdbId": details["id"],
        "title": details.get("title") or "",
        "releaseYear": _release_year(details),
        "runtime": details.get("runtime") or None,
        "genres": [g["name"] for g in details.get("genres") or []],
        "countries": [c["iso_3166_1"] for c in details.get("production_countries") or []],
        "language": details.get("original_language"),
        "directors": people({"Director"}),
        "cast": [p["name"] for p in (credits.get("cast") or [])[:10]],
        "writers": people({"Screenplay", "Writer"}),
        "composers": people({"Original Music Composer"}),
        "cinematographers": people({"Director of Photography"}),
        "editors": people({"Editor"}),
        "studios": [c["name"] for c in details.get("production_companies") or []],
        "voteAverage": details.get("vote_average") or 0,
        "voteCount": details.get("vote_count") or 0,
        "popularity": details.get("popularity") or 0,
        "posterPath": details.get("poster_path"),
    }


OBSCURE_VOTES = 20


def better_known(match: dict, results: list[dict], name: str, year: int) -> dict:
    wanted = _normalise(name)
    votes = match.get("vote_count") or 0
    rivals = [
        r
        for r in results
        if _normalise(r.get("title") or "") == wanted
        and abs((_release_year(r) or 0) - year) <= 1
        and (r.get("vote_count") or 0) >= max(50, 10 * votes)
    ]
    return max(rivals, key=lambda r: r["vote_count"], default=match)


class TmdbClient:
    def __init__(self, api_key: str, client: httpx.AsyncClient):
        self._client = client
        self._limit = asyncio.Semaphore(10)
        is_token = api_key.startswith("ey")
        self._headers = {"Authorization": f"Bearer {api_key}"} if is_token else {}
        self._params = {} if is_token else {"api_key": api_key}

    async def _get(self, path: str, **params) -> dict:
        for attempt in range(4):
            try:
                async with self._limit:
                    response = await self._client.get(
                        BASE + path, params={**self._params, **params}, headers=self._headers
                    )
            except httpx.HTTPError as error:
                if attempt == 3:
                    raise TmdbError(type(error).__name__) from None
            else:
                if response.status_code == 200:
                    return response.json()
                retryable = response.status_code == 429 or response.status_code >= 500
                if not retryable or attempt == 3:
                    raise TmdbError(f"status {response.status_code}")
            await asyncio.sleep(0.5 * 2**attempt)
        raise TmdbError("unreachable")

    async def lookup(self, name: str, year: int | None) -> dict | None:
        match = None
        if year:
            found = await self._get("/search/movie", query=name, primary_release_year=year)
            match = pick_match(found.get("results") or [], name, year)
        if match is None or (match.get("vote_count") or 0) < OBSCURE_VOTES:
            found = await self._get("/search/movie", query=name)
            results = found.get("results") or []
            if match is None:
                match = pick_match(results, name, year)
            elif year:
                match = better_known(match, results, name, year)
        if match is None:
            return None
        details = await self._get(f"/movie/{match['id']}", append_to_response="credits")
        return to_film(details)
