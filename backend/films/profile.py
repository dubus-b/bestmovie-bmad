"""Lecture des pages publiques Letterboxd. Tous les sélecteurs HTML sont ici."""
import re
import time
from urllib.parse import urljoin, urlparse

import requests
from bs4 import BeautifulSoup
from django.conf import settings
from django.core.cache import cache

from .errors import ImportFailure
from .parsing import MAX_FILMS, dedupe, enforce_size

MAX_PAGES = 12
PAGE_DELAY = 1.0  # seconde entre deux pages, par politesse envers Letterboxd
HEADERS = {"User-Agent": "film-ranking/0.1 (lecture de profils et listes publics)", "Accept-Language": "en"}
HOSTS = ("letterboxd.com", "www.letterboxd.com")
RESERVED = {"film", "films", "list", "lists", "journal", "members", "settings", "search"}


def classify_url(url):
    """Retourne ('watched', base_url) ou ('list', base_url), sinon erreur."""
    parsed = urlparse((url or "").strip())
    if parsed.scheme not in ("http", "https") or parsed.netloc.lower() not in (
        "letterboxd.com",
        "www.letterboxd.com",
    ):
        raise ImportFailure("bad_url", "Ce lien n'est pas un lien Letterboxd.")
    parts = [p for p in parsed.path.split("/") if p]
    if len(parts) >= 3 and parts[1] == "list" and parts[0] not in RESERVED:
        return "list", f"https://letterboxd.com/{parts[0]}/list/{parts[2]}/"
    if parts and parts[0] not in RESERVED and (len(parts) == 1 or parts[1] == "films"):
        return "watched", f"https://letterboxd.com/{parts[0]}/films/"
    raise ImportFailure("bad_url", "Ce lien n'est ni un profil ni une liste Letterboxd.")


def parse_page(html):
    """Extrait [{title, year}] d'une page de films ou de liste."""
    soup = BeautifulSoup(html, "html.parser")
    films = []
    # Balisage actuel de Letterboxd (vérifié sur le projet bestmovie) : li.posteritem
    # avec data-item-full-display-name = "Titre (année)". Les anciens attributs restent lus.
    nodes = []
    for li in soup.select("li.posteritem"):
        nodes.append(li.select_one('[data-component-class="LazyPoster"]') or li)
    nodes = nodes or soup.select("[data-film-name], [data-item-name]")
    for el in nodes:
        name = el.get("data-film-name")
        year = el.get("data-film-release-year")
        if not name:
            full = el.get("data-item-full-display-name") or el.get("data-item-name", "")
            m = re.match(r"^(.*) \((\d{4})\)$", full)
            name, year = (m.group(1), m.group(2)) if m else (full, None)
        if name:
            films.append({"title": name.strip(), "year": int(year) if year and str(year).isdigit() else None})
    return films


def _has_next(html):
    return BeautifulSoup(html, "html.parser").select_one(".pagination a.next, a.next, .paginate-nextprev .next") is not None


def _get(url):
    """GET sans suivre les redirections hors de letterboxd.com."""
    for _ in range(3):
        resp = requests.get(url, headers=HEADERS, timeout=10, allow_redirects=False)
        if resp.status_code in (301, 302, 308):
            url = urljoin(url, resp.headers.get("location", ""))
            if urlparse(url).netloc.lower() not in HOSTS:
                raise ImportFailure("unreadable", "La page Letterboxd est illisible.", 502)
            continue
        break
    return resp


def fetch_page(url):
    """Télécharge une page publique (cache court). Erreur typée sinon."""
    key = "lb:" + url
    cached = cache.get(key)
    if cached is not None:
        return cached
    try:
        resp = _get(url)
    except requests.RequestException:
        raise ImportFailure("unreachable", "Letterboxd est injoignable pour le moment.", 502)
    if resp.status_code == 404:
        raise ImportFailure("not_found", "Ce profil ou cette liste n'existe pas.", 404)
    if resp.status_code in (401, 403):
        raise ImportFailure("private", "Ce profil ou cette liste est privé ou inaccessible.", 403)
    if resp.status_code in (429, 503):
        raise ImportFailure("unreachable", "Letterboxd limite les requêtes, réessaie dans un instant.", 502)
    if resp.status_code != 200:
        raise ImportFailure("unreadable", "La page Letterboxd est illisible.", 502)
    cache.set(key, resp.text, settings.LETTERBOXD_CACHE_SECONDS)
    return resp.text


def read_url(url):
    kind, base = classify_url(url)
    films = []
    for page in range(1, MAX_PAGES + 1):
        if page > 1:
            time.sleep(PAGE_DELAY)
        html = fetch_page(base if page == 1 else f"{base}page/{page}/")
        found = parse_page(html)
        if page == 1 and not found:
            raise ImportFailure(
                "unreadable", "Aucun film lisible : le profil est privé ou la page a changé.", 422
            )
        films.extend(found)
        if len(dedupe(films)) > MAX_FILMS or not found or not _has_next(html):
            break
    films = dedupe(films)
    enforce_size(films)
    return kind, films
