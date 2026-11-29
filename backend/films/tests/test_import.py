from unittest import mock

import requests
from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import SimpleTestCase, override_settings

from films import profile, tmdb
from films.errors import ImportFailure
from films.parsing import parse_csv

WATCHED = "Date,Name,Year,Letterboxd URI\n2024-01-01,Heat,1995,u\n2024-01-02,Alien,1979,u\n2024-01-03,Heat,1995,u\n"
LIST = (
    "Letterboxd list export v7\nDate,Name,Tags,URL,Description\n2024-01-01,Ma liste,,u,\n\n"
    "Position,Name,Year,URL,Description\n1,Heat,1995,u,\n2,Alien,1979,u,\n"
)


def fake_lookup(title, year):
    if title == "Alien":
        return {"poster": None, "year": year, "status": "introuvable", "candidates": []}
    return {"poster": "http://img/" + title, "year": year, "status": "sur", "candidates": []}


class ParsingTests(SimpleTestCase):
    def test_watched_dedupes(self):
        kind, films = parse_csv(WATCHED.encode())
        self.assertEqual(kind, "watched")
        self.assertEqual([f["title"] for f in films], ["Heat", "Alien"])

    def test_list_with_metadata_header(self):
        kind, films = parse_csv(LIST.encode())
        self.assertEqual(kind, "list")
        self.assertEqual(len(films), 2)

    def test_malformed(self):
        for raw in (b"hello world", b"\xff\xfe\x00bad", b""):
            with self.assertRaises(ImportFailure) as ctx:
                parse_csv(raw)
            self.assertEqual(ctx.exception.code, "bad_csv")

    def test_too_few(self):
        with self.assertRaises(ImportFailure) as ctx:
            parse_csv(b"Date,Name,Year,Letterboxd URI\n2024,Heat,1995,u\n")
        self.assertEqual(ctx.exception.code, "too_few")

    def test_too_many(self):
        rows = "".join(f"2024,Film{i},2000,u\n" for i in range(201))
        with self.assertRaises(ImportFailure) as ctx:
            parse_csv(("Date,Name,Year,Letterboxd URI\n" + rows).encode())
        self.assertEqual(ctx.exception.code, "too_many")

    def test_exactly_200_ok(self):
        rows = "".join(f"2024,Film{i},2000,u\n" for i in range(200))
        self.assertEqual(len(parse_csv(("Date,Name,Year,Letterboxd URI\n" + rows).encode())[1]), 200)


@mock.patch("films.views.tmdb.lookup", side_effect=fake_lookup)
class CsvViewTests(SimpleTestCase):
    def setUp(self):
        cache.clear()

    def post(self, content):
        f = SimpleUploadedFile("x.csv", content)
        return self.client.post("/api/import/csv", {"file": f})

    def test_valid_with_default_poster(self, _):
        r = self.post(WATCHED.encode())
        self.assertEqual(r.status_code, 200)
        body = r.json()
        self.assertEqual(body["kind"], "watched")
        self.assertEqual(len(body["films"]), 2)
        self.assertIsNone(body["films"][1]["poster"])

    def test_list_kind(self, _):
        self.assertEqual(self.post(LIST.encode()).json()["kind"], "list")

    def test_invalid(self, _):
        r = self.post(b"nope")
        self.assertEqual(r.status_code, 400)
        self.assertIn("message", r.json()["error"])

    def test_too_few_message(self, _):
        r = self.post(b"Date,Name,Year,Letterboxd URI\n2024,Heat,1995,u\n")
        self.assertEqual(r.json()["error"]["code"], "too_few")

    def test_no_file(self, _):
        self.assertEqual(self.client.post("/api/import/csv").status_code, 400)


PAGE = (
    '<ul><li><div data-film-name="Heat" data-film-release-year="1995"></div></li>'
    '<li><div data-film-name="Alien" data-film-release-year="1979"></div></li></ul>'
)
PAGE_NEW = '<ul><li><div data-item-name="Heat (1995)"></div></li><li><div data-item-name="Alien (1979)"></div></li></ul>'


PAGE_REAL = (
    '<ul><li class="posteritem"><div data-component-class="LazyPoster" '
    'data-item-full-display-name="Heat (1995)" data-item-link="/film/heat-1995/"></div></li>'
    '<li class="posteritem"><div data-component-class="LazyPoster" '
    'data-item-full-display-name="Alien (1979)" data-item-link="/film/alien/"></div></li></ul>'
    '<div class="pagination"><a class="next" href="/someone/films/page/2/">Older</a></div>'
)


class Resp:
    def __init__(self, status=200, text=""):
        self.status_code, self.text = status, text


@mock.patch("films.views.tmdb.lookup", side_effect=fake_lookup)
class UrlViewTests(SimpleTestCase):
    def setUp(self):
        cache.clear()

    def post(self, url):
        return self.client.post("/api/import/url", {"url": url}, content_type="application/json")

    def test_profile(self, _):
        with mock.patch("films.profile.requests.get", return_value=Resp(200, PAGE)):
            r = self.post("https://letterboxd.com/someone/")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.json()["kind"], "watched")
        self.assertEqual(len(r.json()["films"]), 2)

    def test_current_letterboxd_markup_and_pagination(self, _):
        pages = [Resp(200, PAGE_REAL), Resp(200, PAGE_REAL.replace("next", "x").replace("Heat", "Se7en"))]
        with mock.patch("films.profile.time.sleep"), mock.patch("films.profile.requests.get", side_effect=pages):
            r = self.post("https://letterboxd.com/someone/")
        titles = [f["title"] for f in r.json()["films"]]
        self.assertEqual(titles, ["Heat", "Alien", "Se7en"])

    def test_rate_limited(self, _):
        with mock.patch("films.profile.requests.get", return_value=Resp(429)):
            r = self.post("https://letterboxd.com/someone/")
        self.assertEqual(r.json()["error"]["code"], "unreachable")

    def test_list_no_year_filter_kind(self, _):
        with mock.patch("films.profile.requests.get", return_value=Resp(200, PAGE_NEW)):
            r = self.post("https://letterboxd.com/someone/list/best/")
        self.assertEqual(r.json()["kind"], "list")

    def test_private_not_found_unreadable(self, _):
        for status, code in ((403, "private"), (404, "not_found"), (500, "unreadable")):
            cache.clear()
            with mock.patch("films.profile.requests.get", return_value=Resp(status)):
                r = self.post("https://letterboxd.com/someone/")
            self.assertEqual(r.json()["error"]["code"], code)

    def test_unreadable_html(self, _):
        with mock.patch("films.profile.requests.get", return_value=Resp(200, "<html></html>")):
            r = self.post("https://letterboxd.com/someone/")
        self.assertEqual(r.json()["error"]["code"], "unreadable")

    def test_network_error(self, _):
        with mock.patch("films.profile.requests.get", side_effect=requests.ConnectionError):
            r = self.post("https://letterboxd.com/someone/")
        self.assertEqual(r.json()["error"]["code"], "unreachable")

    def test_bad_url(self, _):
        for url in ("https://example.com/x/", "not a url", "https://letterboxd.com/"):
            self.assertEqual(self.post(url).json()["error"]["code"], "bad_url")


@override_settings(TMDB_TOKEN="secret")
class TmdbTests(SimpleTestCase):
    def setUp(self):
        cache.clear()

    def test_poster_and_cache(self):
        resp = mock.Mock(json=lambda: {"results": [{"id": 1, "title": "Heat", "poster_path": "/p.jpg", "release_date": "1995-12-15"}]})
        with mock.patch("films.tmdb.requests.get", return_value=resp) as get:
            a = tmdb.lookup("Heat", 1995)
            b = tmdb.lookup("Heat", 1995)
        self.assertEqual(get.call_count, 1)
        self.assertEqual(a, b)
        self.assertTrue(a["poster"].endswith("/p.jpg"))

    def test_no_match_and_failure(self):
        resp = mock.Mock(json=lambda: {"results": []})
        with mock.patch("films.tmdb.requests.get", return_value=resp):
            self.assertIsNone(tmdb.lookup("Zzz", 2000)["poster"])
        with mock.patch("films.tmdb.requests.get", side_effect=requests.Timeout):
            self.assertIsNone(tmdb.lookup("Yyy", 2000)["poster"])

    @override_settings(TMDB_TOKEN="")
    def test_no_token(self):
        self.assertIsNone(tmdb.lookup("Heat", 1995)["poster"])


@mock.patch("films.views.tmdb.lookup", side_effect=fake_lookup)
@override_settings(RATE_IMPORT=2, RATE_IMPORT_WINDOW=600, TRUST_PROXY=False)
class RateLimitTests(SimpleTestCase):
    def setUp(self):
        cache.clear()

    def post_csv(self, **extra):
        f = SimpleUploadedFile("x.csv", WATCHED.encode())
        return self.client.post("/api/import/csv", {"file": f}, **extra)

    def test_refuses_beyond_quota_with_clear_message(self, _):
        self.assertEqual(self.post_csv().status_code, 200)
        self.assertEqual(self.post_csv().status_code, 200)
        r = self.post_csv()
        self.assertEqual(r.status_code, 429)
        self.assertEqual(r.json()["error"]["code"], "rate_limited")
        self.assertIn("Réessaie dans", r.json()["error"]["message"])
        self.assertTrue(int(r["Retry-After"]) > 0)

    def test_url_route_shares_the_quota(self, _):
        self.post_csv()
        self.post_csv()
        r = self.client.post("/api/import/url", {"url": "https://letterboxd.com/x/"}, content_type="application/json")
        self.assertEqual(r.status_code, 429)

    def test_other_address_has_its_own_quota(self, _):
        for _i in range(3):
            self.post_csv(REMOTE_ADDR="1.1.1.1")
        self.assertEqual(self.post_csv(REMOTE_ADDR="2.2.2.2").status_code, 200)

    @override_settings(TRUST_PROXY=True)
    def test_behind_proxy_uses_forwarded_address(self, _):
        for _i in range(3):
            self.post_csv(HTTP_X_FORWARDED_FOR="9.9.9.9, 3.3.3.3")
        self.assertEqual(self.post_csv(HTTP_X_FORWARDED_FOR="9.9.9.9, 4.4.4.4").status_code, 200)
        self.assertEqual(self.post_csv(HTTP_X_FORWARDED_FOR="9.9.9.9, 3.3.3.3").status_code, 429)

    @override_settings(RATE_IMPORT=0)
    def test_zero_means_unlimited(self, _):
        for _i in range(5):
            self.assertEqual(self.post_csv().status_code, 200)


@mock.patch("films.views.tmdb.lookup", side_effect=fake_lookup)
@override_settings(RATE_IMPORT=2, RATE_IMPORT_WINDOW=600)
class RateLimitCacheDownTests(SimpleTestCase):
    def test_cache_down_lets_requests_through(self, _):
        with mock.patch("films.ratelimit.cache.incr", return_value=None):
            for _i in range(5):
                r = self.client.post("/api/import/csv", {"file": SimpleUploadedFile("x.csv", WATCHED.encode())})
                self.assertEqual(r.status_code, 200)
