---
title: 'Importer mes films'
type: feature
ticket: '1'
created: '2026-12-02'
status: built
baseline_revision: 'dc596b8d1e6340ab12e8b38849887f4a825ff511'
route: full
route_source: auto
risk: medium
review: quick
review_source: pinned
lenses_ran: []
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Le dépôt est vide. L'utilisateur n'a aucun moyen d'obtenir une liste de films prête à classer depuis Letterboxd.

**Approach:** Première tranche du site web (mobile d'abord) : import d'un CSV, d'un lien de profil public ou d'une liste Letterboxd, filtre d'année, affiches TMDB, mesure d'échec du lien. Les 9 critères de la story font foi.

## Boundaries & Constraints

**Always:** aucun compte ; rien n'est stocké côté serveur ; liste limitée à 200 films, minimum 2 ; un film présent deux fois n'est gardé qu'une fois ; film sans correspondance ou sans affiche gardé avec une affiche par défaut ; token TMDB lu depuis une variable d'environnement, jamais committé.

**Decisions (2026-12-02):** pile imposée : Django + Django REST Framework (Python) pour le serveur, React pour l'interface. Le serveur n'a pas de base et ne conserve aucune liste ni aucun classement d'utilisateur : ses routes lisent un profil ou une liste Letterboxd et appellent TMDB. Redis sert uniquement de cache à durée de vie courte pour les réponses TMDB et les pages Letterboxd lues (décision du 2026-12-02) ; le serveur reste utilisable sans Redis. L'échec d'import par lien est compté dans le navigateur (localStorage), relevable en console.

**Docker (décision du 2026-12-02, remplace le refus précédent) :** Redis tourne dans Docker via un `docker-compose.yml` à la racine (service Redis seul). Django et React restent lancés en natif ; pas de Dockerfile pour l'application dans cette story.

**Never:** duels, classement, export, lien partageable (stories 2 et 3, ou repoussé) ; écriture sur Letterboxd.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| CSV valide | export Letterboxd | films reconnus avec affiches | film sans affiche : affiche par défaut |
| CSV mal formé | fichier invalide | rien importé | message clair, nouvel essai possible |
| Filtre d'année | liste + année | seuls les films de l'année | année sans film : liste vide annoncée |
| Lien de profil | profil public | films vus listés | illisible, privé ou inexistant : message + repli CSV, événement d'échec |
| Liste Letterboxd | CSV ou lien | films listés, sans filtre d'année | idem |
| Taille | plus de 200 ou moins de 2 films | refus avec message | message demande plus de films si moins de 2 |

</frozen-after-approval>

## Code Map

Dépôt vide ; tout est créé. Racine : `backend/` (Django) et `frontend/` (React).

## Tasks & Acceptance

**Execution:**
- [x] `backend/` -- projet Django + DRF (`config`, appli `films`), sans modèle ni base utile, `TMDB_TOKEN` lu depuis l'environnement, `.env.example`, `.gitignore` -- socle et secret hors dépôt
- [x] `docker-compose.yml` -- service `redis` seul (image officielle, port 6379), `REDIS_URL=redis://localhost:6379/0` dans `.env.example` -- cache local sans installer Redis
- [x] `backend/config/settings.py` -- cache Django via `django-redis` quand `REDIS_URL` est défini, sinon cache mémoire ; durée de vie courte (affiches 24 h, pages Letterboxd 10 min) -- cache sans stockage d'utilisateur
- [x] `backend/films/parsing.py` -- lire un CSV Letterboxd (films vus ou liste, y compris l'en-tête de méta-données d'une liste), dédoublonner, refuser plus de 200 ou moins de 2 films -- critères 1, 2, 6, 7
- [x] `backend/films/profile.py` -- lire (via le cache) les films d'un profil ou d'une liste publics par leur URL ; profil illisible, privé ou inexistant : erreur typée -- critères 4, 5, 6
- [x] `backend/films/tmdb.py` -- affiche et année par titre + année, via le cache ; sans correspondance : affiche par défaut -- critère 1
- [x] `backend/films/views.py`, `urls.py` -- `POST /api/import/csv`, `POST /api/import/url` renvoyant films, kind (`watched` ou `list`) et erreurs lisibles -- critères 1 à 7
- [x] `backend/films/tests/` -- tests de chaque ligne de la matrice, TMDB et Letterboxd simulés -- vérification sans réseau
- [x] `frontend/` -- app Vite React TS, proxy `/api`, écran d'import (fichier ou lien), liste avec affiches, filtre d'année masqué pour une liste, messages d'erreur, repli CSV -- critères 1 à 8
- [x] `frontend/src/metrics.ts` -- compteur d'échecs d'import par lien dans localStorage -- critère 9
- [x] `frontend/` tests (Vitest) -- filtre d'année, compteur d'échec, affichage des erreurs -- critères 3, 5, 9

**Acceptance Criteria:**
- Les 9 critères de `story-importer-mes-films.md` sont satisfaits.
- Aucune inscription demandée ; rien de ce que l'utilisateur importe n'est conservé côté serveur, Redis ne contient que des réponses TMDB et des pages Letterboxd.
- Le token TMDB n'apparaît ni dans le code, ni dans le dépôt, ni dans le navigateur.

## Implementation Notes

- Selectors Letterboxd repris du projet `bestmovie` de l'utilisateur (`li.posteritem`, `data-item-full-display-name`, `.pagination a.next`), qui fonctionne sur de vraies pages ; le User-Agent n'y reprend pas l'e-mail personnel. Pause d'une seconde entre pages, redirections limitées à letterboxd.com, 429 et 503 traités comme « injoignable ».
- Dépendances figées dans `backend/requirements.txt`.

## Plan Change Log

## Review Triage Log

Passe 1 (quick) :
- medium, patch — compteur d'échecs comptait aussi les refus de taille et le réseau ; limité aux échecs de lecture (private, not_found, unreadable, unreachable), idem pour le repli CSV.
- medium, patch — une liste restait affichée après un import raté ; `setFilms(null)` à l'échec.
- medium, patch — `url` non texte donnait une 500 ; coercition dans la vue.
- medium, patch — pas de `requirements.txt` ; ajouté.
- medium, patch — sélecteurs Letterboxd non vérifiés ; remplacés par ceux d'un projet fonctionnel de l'utilisateur, testés sur ce balisage.
- low, defer — année TMDB décalée d'un an : affiche par défaut ; relance sans année à envisager.
- low, defer — DEBUG, SECRET_KEY et ALLOWED_HOSTS par défaut : durcir au déploiement (story 3).
- low, patch — langue et titre de `index.html`.
- false/low, rejeté — lacunes de tests secondaires et redirections : redirections désormais limitées à letterboxd.com.

## Design Notes

- Le filtre d'année s'applique dans le navigateur sur l'année de chaque film ; un film catalogué sur l'année précédente est écarté, c'est accepté par le PRD.
- Un CSV de liste commence par un bloc de méta-données avant la ligne `Position,Name,Year,URL,Description` ; un CSV de films vus est `Date,Name,Year,Letterboxd URI`. Le serveur détecte le type et le renvoie.
- La lecture de page est fragile : isoler les sélecteurs HTML dans un seul module, vérifier sur une vraie page publique pendant la construction.
- Le Python par défaut de la machine est 3.9, trop ancien pour Django récent : créer `backend/.venv` avec `uv venv --python 3.12` et y installer Django, DRF, django-redis, requests, BeautifulSoup.
- Redis est un cache de réponses externes, jamais un stockage d'utilisateur : la clé vient du titre + année ou de l'URL lue, jamais de la liste importée. Sans `REDIS_URL`, un cache mémoire prend le relais (dev et tests).

## Verification

**Commands:**
- `cd backend && .venv/bin/python manage.py test` -- expected: tous les tests passent
- `cd frontend && npm test -- --run` -- expected: tous les tests passent
- `cd frontend && npm run build` -- expected: build sans erreur

**Manual checks (if no CLI):**
- Avec `REDIS_URL` défini, un second import des mêmes films ne rappelle pas TMDB (vérifier avec `docker compose exec redis redis-cli keys '*'` qu'aucune clé ne porte une liste d'utilisateur).
- Avec un vrai token TMDB (fourni par toi) et un vrai export CSV : la liste s'affiche avec les affiches.
- Avec un lien de profil public réel, puis un lien privé : liste dans le premier cas, message et repli CSV dans le second.
