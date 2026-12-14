import re

import httpx

SEARCH = "https://itunes.apple.com/search"
COUNTRIES = ("US", "IN")
MARKERS = ("original", "the original", "motion picture", "soundtrack", "music from", "score", "official")
ALBUM_WORDS = re.compile(r"soundtrack|motion picture|original score|music from", re.I)
NOT_THE_REAL_THING = re.compile(r"tribute|karaoke|cover|inspired by|lullaby|remix|piano|8-bit", re.I)


class ItunesError(Exception):
    pass


def _words(text: str) -> str:
    return " ".join(re.findall(r"\w+", text.casefold()))


def _is_album_of(album: str, film: str) -> bool:
    if not ALBUM_WORDS.search(album) or NOT_THE_REAL_THING.search(album):
        return False
    album, film = _words(album), _words(film)
    if any(album.startswith(f"{film} {marker}") for marker in MARKERS):
        return True
    return album.endswith(f"motion picture {film}")


def pick_track(results: list[dict], name: str, year: int | None) -> dict | None:
    for r in results:
        if not r.get("previewUrl") or not _is_album_of(r.get("collectionName") or "", name):
            continue
        if NOT_THE_REAL_THING.search(f"{r.get('trackName')} {r.get('artistName')}"):
            continue
        released = (r.get("releaseDate") or "")[:4]
        if year and year >= 2000 and released.isdigit() and abs(int(released) - year) > 2:
            continue
        return {
            "title": r.get("trackName"),
            "artist": r.get("artistName"),
            "previewUrl": r["previewUrl"],
            "link": r.get("trackViewUrl"),
        }
    return None


async def find_track(client: httpx.AsyncClient, name: str, year: int | None) -> dict | None:
    for country in COUNTRIES:
        params = {"term": f"{name} soundtrack", "media": "music", "entity": "song", "limit": 50, "country": country}
        try:
            response = await client.get(SEARCH, params=params)
            response.raise_for_status()
            results = response.json().get("results") or []
        except (httpx.HTTPError, ValueError) as error:
            raise ItunesError(str(error)) from error
        track = pick_track(results, name, year)
        if track:
            return track
    return None
