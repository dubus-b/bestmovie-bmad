---
title: 'Fiabiliser la correspondance des affiches'
type: feature
ticket: '3'
created: '2026-12-02'
status: built
baseline_revision: '5690a39ea18a8cb0f7308c6933c1e2b6dc98ae15'
route: full
route_source: auto
risk: medium
review: none
review_source: pinned
lenses_ran: []
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** `tmdb.lookup` prend toujours le premier résultat de TMDB : un remake homonyme ou un film dont l'année diffère d'un an reçoit la mauvaise affiche, ou la mauvaise absence d'affiche, sans que personne le sache.

**Approach:** chaque film est recherché une seule fois sans filtre d'année, puis classé `sur`, `a_verifier` ou `introuvable` par une logique portée de l'autre implémentation (nom normalisé et comparé au titre et au titre original, écart d'année toléré jusqu'à 2, homonymes de même année = ambigu). Les `a_verifier` portent jusqu'à 5 candidats (id, titre, année, affiche). Sur l'écran d'import, une section « À vérifier » ne montre que ces films et laisse choisir un candidat, qui remplace l'affiche et l'année du film ; les films sûrs ne changent rien à l'écran.

**Boundaries & Constraints**

**Always:** une seule requête TMDB par film (pas d'appel de détail), donc pas de coût de plus par import ; le quota d'import de la story 2 reste le seul garde-fou ; le résultat reste dans le cache par titre et année.

**Never:** pas d'endpoint de recherche manuelle (hors de cette story ; noté dans `deferred-work.md`) ; les films « introuvable » restent affichés avec l'affiche par défaut, sans écran de correction ; pas de changement du tri ni du classement (story 4).

## I/O & Edge-Case Matrix

| Scénario | Entrée | Résultat | Erreur |
|----------|--------|----------|--------|
| Sûr | « Heat » 1995, un seul titre égal à cet an | `sur`, affiche, aucun candidat | — |
| Remake homonyme | « Dune » 2021, TMDB renvoie Dune 1984 et 2021 | `sur` sur 2021 | — |
| Homonymes de même année | « Parasite » 2019, deux fiches 2019 | `a_verifier`, 2 candidats | — |
| Année décalée | « Annette » 2020, fiche en 2021 | `a_verifier`, candidat 2021 | — |
| Titre non latin | « 千と千尋の神隠し » 2001 | `sur` via le titre original | — |
| Aucun résultat plausible | « Zzzz » | `introuvable`, affiche par défaut | TMDB en panne : `introuvable`, non mis en cache |

</frozen-after-approval>

## Code Map

- `backend/films/tmdb.py` -- `lookup` : recherche sans année, appelle `matching`, renvoie `poster`, `year`, `status`, `candidates` ; clé de cache renommée `tmdb2:`.
- `backend/films/matching.py` -- neuf : `normalize`, `rank`, `classify` (portés de `bestmovie/backend/app/tmdb/matcher.py`, sans async ni appel de détail).
- `backend/films/views.py` -- `enrich` ajoute `status` et `candidates` à chaque film.
- `backend/films/tests/test_import.py` -- `TmdbTests` à mettre à jour (forme du résultat) ; `fake_lookup` renvoie `status`.
- `backend/films/tests/test_matching.py` -- neuf : cas piégeux de la matrice.
- `frontend/src/films.ts` -- types `Candidate`, `status`, `candidates` sur `Film`.
- `frontend/src/Verify.tsx` -- neuf : section « À vérifier » (choix parmi les candidats).
- `frontend/src/App.tsx` -- affiche `Verify` au-dessus de la grille et applique le choix dans `films`.
- `frontend/src/index.css`, `frontend/src/App.test.tsx` -- styles et test du choix.

## Tasks & Acceptance

**Execution:**
- [ ] `backend/films/matching.py` -- porter normalize/rank/classify -- cœur de la fiabilité
- [ ] `backend/films/tmdb.py` -- recherche sans année et classification -- remplace `results[0]`
- [ ] `backend/films/views.py` -- exposer `status` et `candidates`
- [ ] `backend/films/tests/` -- tests de la matrice, mise à jour des tests existants
- [ ] `frontend/src/{films.ts,Verify.tsx,App.tsx,index.css,App.test.tsx}` -- section « À vérifier » et son test

**Acceptance Criteria:**
- Given une liste avec un remake homonyme, un titre non latin et un film décalé d'un an, when elle est importée, then les films sûrs ne déclenchent aucun écran de plus et le film décalé apparaît dans « À vérifier » avec au moins un candidat.
- Given un film « à vérifier », when la personne choisit un candidat, then son affiche et son année remplacent ceux du film dans la liste à classer.

## Implementation Notes

Écart au plan : l'écran « À vérifier » est une section de l'écran d'import, pas un écran séparé. La dette « relancer sans l'année » est absorbée : la recherche se fait sans année et le classement tolère un écart de 2 ans (les films décalés deviennent « à vérifier » avec candidats). Non vérifié contre le vrai TMDB : les tests simulent ses réponses.

## Verification

**Commands:**
- `cd backend && .venv/bin/python manage.py test` -- expected: tous les tests passent
- `cd frontend && npx vitest run && npm run lint && npm run build` -- expected: sans erreur

## Review Triage Log

Revue en sous-agent non lancée (non demandée) ; relecture en ligne. Deux points différés dans `deferred-work.md` : recherche manuelle pour les « introuvable », et conservation du choix après retour à l'import.
