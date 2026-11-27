import requests
from django.conf import settings
from django.core.cache import cache

from .matching import CHECK, MAX_CANDIDATES, MISSING, classify, rank, year_of

SEARCH_URL = "https://api.themoviedb.org/3/search/movie"
IMAGE_BASE = "https://image.tmdb.org/t/p/w342"


def _poster(item):
    return IMAGE_BASE + item["poster_path"] if item.get("poster_path") else None


def _candidate(item):
    return {
        "id": item["id"],
        "title": item.get("title") or item.get("original_title") or "",
        "year": year_of(item),
        "poster": _poster(item),
    }


def lookup(title, year):
    """Retourne {poster, year, status, candidates} ; status vaut sur, a_verifier ou introuvable."""
    fallback = {"poster": None, "year": year, "status": MISSING, "candidates": []}
    if not settings.TMDB_TOKEN:
        return fallback
    key = f"tmdb2:{title.casefold()}:{year or ''}"
    cached = cache.get(key)
    if cached is not None:
        return cached
    # Pas de filtre d'année : on classe nous-mêmes, ce qui garde un film dont l'année diffère d'un an.
    try:
        resp = requests.get(
            SEARCH_URL,
            params={"query": title, "language": "en-US"},
            headers={"Authorization": f"Bearer {settings.TMDB_TOKEN}"},
            timeout=8,
        )
        resp.raise_for_status()
        results = resp.json().get("results", [])
    except (requests.RequestException, ValueError):
        return fallback  # non mis en cache : nouvel essai possible
    ranked = rank(title, year, results)
    status = classify(year, ranked)
    result = fallback
    if ranked:
        top = ranked[0][3]
        result = {
            "poster": _poster(top),
            "year": year or year_of(top),
            "status": status,
            "candidates": [_candidate(r[3]) for r in ranked[:MAX_CANDIDATES]] if status == CHECK else [],
        }
    cache.set(key, result, settings.POSTER_CACHE_SECONDS)
    return result
