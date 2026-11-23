import csv
import io

from .errors import ImportFailure

MAX_FILMS = 200
MIN_FILMS = 2

WATCHED_HEADER = ["date", "name", "year", "letterboxd uri"]


def _clean(row):
    return {(k or "").strip().lower(): (v or "").strip() for k, v in row.items() if k is not None}


def _parse_year(value):
    try:
        return int(value)
    except (TypeError, ValueError):
        return None


def enforce_size(films):
    if len(films) > MAX_FILMS:
        raise ImportFailure(
            "too_many", f"La liste compte {len(films)} films ; le maximum est {MAX_FILMS}."
        )
    if len(films) < MIN_FILMS:
        raise ImportFailure(
            "too_few", "Il faut au moins 2 films pour classer : importe-en davantage."
        )


def dedupe(films):
    seen, out = set(), []
    for film in films:
        key = (film["title"].casefold(), film["year"])
        if key not in seen:
            seen.add(key)
            out.append(film)
    return out


def parse_csv(raw):
    """Retourne (kind, films) pour un CSV Letterboxd de films vus ou de liste."""
    try:
        text = raw.decode("utf-8-sig")
    except (UnicodeDecodeError, AttributeError):
        raise ImportFailure("bad_csv", "Ce fichier n'est pas un CSV Letterboxd lisible.")
    rows = list(csv.reader(io.StringIO(text)))
    header_index, kind = None, None
    for i, row in enumerate(rows):
        cells = [c.strip().lower() for c in row]
        if "name" in cells and "year" in cells:
            header_index = i
            kind = "list" if "position" in cells else "watched"
            break
    if header_index is None:
        raise ImportFailure("bad_csv", "Ce fichier n'est pas un export CSV Letterboxd valide.")
    header = [c.strip() for c in rows[header_index]]
    films = []
    for row in rows[header_index + 1:]:
        if not any(c.strip() for c in row):
            continue
        data = _clean(dict(zip(header, row)))
        title = data.get("name", "")
        if not title:
            continue
        films.append({"title": title, "year": _parse_year(data.get("year"))})
    films = dedupe(films)
    enforce_size(films)
    return kind, films
