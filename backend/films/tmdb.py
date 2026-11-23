import requests
from django.conf import settings
from django.core.cache import cache

SEARCH_URL = "https://api.themoviedb.org/3/search/movie"
IMAGE_BASE = "https://image.tmdb.org/t/p/w342"


def lookup(title, year):
    """Retourne {poster, year} ; poster None si pas de correspondance."""
    fallback = {"poster": None, "year": year}
    if not settings.TMDB_TOKEN:
        return fallback
    key = f"tmdb:{title.casefold()}:{year or ''}"
    cached = cache.get(key)
    if cached is not None:
        return cached
    params = {"query": title}
    if year:
        params["year"] = year
    try:
        resp = requests.get(
            SEARCH_URL,
            params=params,
            headers={"Authorization": f"Bearer {settings.TMDB_TOKEN}"},
            timeout=8,
        )
        resp.raise_for_status()
        results = resp.json().get("results", [])
    except (requests.RequestException, ValueError):
        return fallback  # non mis en cache : nouvel essai possible
    result = fallback
    if results:
        top = results[0]
        release = (top.get("release_date") or "")[:4]
        result = {
            "poster": IMAGE_BASE + top["poster_path"] if top.get("poster_path") else None,
            "year": year or (int(release) if release.isdigit() else None),
        }
    cache.set(key, result, settings.POSTER_CACHE_SECONDS)
    return result
