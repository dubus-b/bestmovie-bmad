from unittest import mock

from django.core.cache import cache
from django.test import SimpleTestCase, override_settings

from films import tmdb


def item(i, title, date, original=None, pop=10, poster=True):
    return {
        "id": i,
        "title": title,
        "original_title": original or title,
        "release_date": date,
        "popularity": pop,
        "poster_path": "/p%d.jpg" % i if poster else None,
    }


@override_settings(TMDB_TOKEN="secret")
class MatchingTests(SimpleTestCase):
    def setUp(self):
        cache.clear()

    def lookup(self, title, year, results):
        resp = mock.Mock(json=lambda: {"results": results})
        with mock.patch("films.tmdb.requests.get", return_value=resp):
            return tmdb.lookup(title, year)

    def test_sure_single_match(self):
        r = self.lookup("Heat", 1995, [item(1, "Heat", "1995-12-15")])
        self.assertEqual(r["status"], "sur")
        self.assertEqual(r["candidates"], [])
        self.assertTrue(r["poster"].endswith("/p1.jpg"))

    def test_remake_with_same_title_picks_the_right_year(self):
        r = self.lookup("Dune", 2021, [item(1, "Dune", "1984-12-14"), item(2, "Dune", "2021-09-15", pop=200)])
        self.assertEqual(r["status"], "sur")
        self.assertTrue(r["poster"].endswith("/p2.jpg"))

    def test_same_title_same_year_needs_checking(self):
        r = self.lookup("Parasite", 2019, [item(8, "Parasite", "2019-05-30", "기생충"), item(9, "Parasite", "2019-03-01")])
        self.assertEqual(r["status"], "a_verifier")
        self.assertEqual([c["id"] for c in r["candidates"]], [8, 9])

    def test_year_off_by_one_needs_checking_with_candidate(self):
        r = self.lookup("Annette", 2020, [item(6, "Annette", "2021-07-06")])
        self.assertEqual(r["status"], "a_verifier")
        self.assertEqual(r["candidates"][0]["year"], 2021)

    def test_non_latin_title_matches_original_title(self):
        r = self.lookup("千と千尋の神隠し", 2001, [item(5, "Spirited Away", "2001-07-20", "千と千尋の神隠し")])
        self.assertEqual(r["status"], "sur")

    def test_localized_title_kept_when_year_matches(self):
        r = self.lookup("Spirited Away", 2001, [item(5, "Le Voyage de Chihiro", "2001-07-20", "千と千尋の神隠し")])
        self.assertEqual(r["status"], "a_verifier")

    def test_year_gap_too_big_is_missing(self):
        r = self.lookup("Dune", 2021, [item(1, "Dune", "1984-12-14")])
        self.assertEqual(r["status"], "introuvable")
        self.assertIsNone(r["poster"])

    def test_no_result_is_missing_and_at_most_five_candidates(self):
        self.assertEqual(self.lookup("Zzzz", 2000, [])["status"], "introuvable")
        many = [item(i, "Joker", "2019-10-01") for i in range(1, 9)]
        self.assertEqual(len(self.lookup("Joker", 2019, many)["candidates"]), 5)
