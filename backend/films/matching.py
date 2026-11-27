"""Choix de la fiche TMDB pour un film Letterboxd. Logique portée de l'autre implémentation (bestmovie)."""
import difflib
import re
import unicodedata

SURE, CHECK, MISSING = "sur", "a_verifier", "introuvable"
MAX_CANDIDATES = 5
MIN_NAME_SCORE = 0.8
MAX_YEAR_GAP = 2


def normalize(s):
    s = unicodedata.normalize("NFKD", s).casefold()
    s = "".join(c for c in s if not unicodedata.combining(c))
    s = s.replace("&", " and ")
    s = re.sub(r"[^\w]+", " ", s, flags=re.UNICODE)
    s = re.sub(r"^(the|a|an|le|la|les|l|un|une)\s+", "", s.strip())
    return s.strip()


def year_of(item):
    d = item.get("release_date") or ""
    return int(d[:4]) if d[:4].isdigit() else None


def name_score(query, item):
    q = normalize(query)
    best = 0.0
    for t in (item.get("title"), item.get("original_title")):
        if not t:
            continue
        n = normalize(t)
        if n == q:
            return 1.0
        best = max(best, difflib.SequenceMatcher(None, q, n).ratio())
    return best


def rank(query, year, results):
    """Candidats plausibles, du meilleur au moins bon : (nom, écart d'année, -popularité, fiche)."""
    out = []
    for pos, item in enumerate(results):
        score = name_score(query, item)
        y = year_of(item)
        gap = abs(y - year) if (y is not None and year is not None) else None
        name_ok = score >= MIN_NAME_SCORE
        # Titre localisé non reconnu : on garde la fiche si l'année colle et qu'elle est bien classée.
        alt_ok = score < MIN_NAME_SCORE and gap == 0 and pos < 3
        if not (name_ok or alt_ok):
            continue
        if gap is not None and gap > MAX_YEAR_GAP:
            continue
        out.append((score, gap if gap is not None else 99, -(item.get("popularity") or 0.0), item))
    out.sort(key=lambda t: (-t[0], t[1], t[2]))
    return out


def classify(year, ranked):
    if not ranked:
        return MISSING
    score, gap, _, _ = ranked[0]
    if score < 1.0:
        return CHECK
    # Seul un homonyme de même écart d'année (ou, sans année, n'importe lequel) rend le choix ambigu.
    rivals = [r for r in ranked[1:] if r[0] >= 1.0 and (year is None or r[1] == gap)]
    if year is None:
        return SURE if not rivals and len(ranked) == 1 else CHECK
    if gap == 0 and not rivals:
        return SURE
    return CHECK
