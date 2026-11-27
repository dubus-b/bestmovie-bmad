from concurrent.futures import ThreadPoolExecutor

from rest_framework.response import Response
from rest_framework.views import APIView

from . import profile, ratelimit, tmdb
from .errors import ImportFailure
from .parsing import parse_csv


def enrich(films):
    with ThreadPoolExecutor(max_workers=8) as pool:
        infos = list(pool.map(lambda f: tmdb.lookup(f["title"], f["year"]), films))
    return [
        {
            "title": f["title"],
            "year": info["year"],
            "poster": info["poster"],
            "status": info["status"],
            "candidates": info["candidates"],
        }
        for f, info in zip(films, infos)
    ]


def _ok(kind, films):
    return Response({"kind": kind, "films": enrich(films)})


def _fail(exc):
    return Response({"error": {"code": exc.code, "message": exc.message}}, status=exc.status)


def _too_many(request):
    wait = ratelimit.retry_after(request)
    if wait is None:
        return None
    minutes = -(-wait // 60)
    response = _fail(
        ImportFailure(
            "rate_limited",
            f"Trop d'imports en peu de temps. Réessaie dans {minutes} minute{'s' if minutes > 1 else ''}.",
            429,
        )
    )
    response["Retry-After"] = str(wait)
    return response


class ImportCsvView(APIView):
    def post(self, request):
        if (limited := _too_many(request)) is not None:
            return limited
        upload = request.FILES.get("file")
        if upload is None:
            return _fail(ImportFailure("bad_csv", "Aucun fichier reçu."))
        try:
            kind, films = parse_csv(upload.read())
        except ImportFailure as exc:
            return _fail(exc)
        return _ok(kind, films)


class ImportUrlView(APIView):
    def post(self, request):
        if (limited := _too_many(request)) is not None:
            return limited
        data = request.data
        url = data.get("url", "") if hasattr(data, "get") else ""
        try:
            kind, films = profile.read_url(url if isinstance(url, str) else "")
        except ImportFailure as exc:
            return _fail(exc)
        return _ok(kind, films)
