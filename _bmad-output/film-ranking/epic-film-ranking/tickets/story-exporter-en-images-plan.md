---
title: 'Exporter en images'
type: feature
ticket: '3'
created: '2026-12-02'
status: built
baseline_revision: 'c4005daf54ad388a91fa3e0b3c0e1a0a3dc3b925'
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

**Problem:** Le classement ne sort pas du site : on ne peut ni le partager en story, ni mesurer le temps import → export, et le site n'existe qu'en local.

**Approach:** Depuis le classement, un bouton génère dans le navigateur deux images 9:16, top 10 et flop 10, d'après l'ordre affiché (corrigé à la main compris). La durée import → export est enregistrée. Le site est préparé pour un serveur de l'utilisateur via Docker : un conteneur sert Django et le frontend, Redis à côté. Les 7 critères de la story font foi.

## Boundaries & Constraints

**Decisions (2026-12-02) :** hébergement sur un serveur de l'utilisateur via Docker ; l'utilisateur fournit l'hôte, le domaine et les secrets, et lance la mise en ligne.

**Always:** images générées dans le navigateur, sans appel serveur ; 1080 × 1920 px (9:16), PNG ; le top prend les ⌈n/2⌉ premiers films au plus 10, le flop les ⌊n/2⌋ derniers au plus 10, sans film commun, le dernier film en bas du flop ; ordre = classement affiché ; affiche absente ou illisible : cadre par défaut ; aucune connexion demandée ; en production DEBUG est éteint, la clé secrète et les hôtes autorisés viennent de l'environnement, le token TMDB ne figure dans aucune image du dépôt.

**Never:** lien partageable (repoussé) ; modifier le classement ; stocker quoi que ce soit côté serveur ; embarquer secrets ou domaine dans le dépôt ; lancer ou configurer le serveur de l'utilisateur.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Export normal | 20 films classés | 2 images 9:16 : top 10 et flop 10 | n/a |
| Classement corrigé | un film déplacé | les images suivent l'ordre affiché | n/a |
| Classement partiel | arrêt anticipé | images d'après le classement partiel | n/a |
| Petite liste | 3 films | top 2, flop 1, sans doublon, sans rang vide | n/a |
| Affiche illisible | image bloquée ou absente | cadre par défaut, export réussi | aucune erreur bloquante |
| Mesure | export d'un classement | durée import → export et événement « export » enregistrés | session sans date d'import : durée vide, export réussi |
| Production | variables d'environnement absentes | le serveur refuse de démarrer sans clé secrète | message clair dans les logs |

</frozen-after-approval>

## Code Map

- `frontend/src/Ranking.tsx` -- écran de classement ; y ajouter le bouton d'export ; ne pas changer le glisser-déposer.
- `frontend/src/duel.ts` -- `ranking` ; l'ordre affiché est `session.manualOrder ?? ranking(...)`.
- `frontend/src/session.ts` -- type `Session` ; ajouter la date d'import.
- `frontend/src/metrics.ts` -- événements locaux, modèle `recordFirstDuel`.
- `frontend/src/App.tsx` -- `startRanking` crée la session ; y poser la date d'import.
- `backend/config/settings.py`, `urls.py`, `.env` -- réglages à durcir ; `backend/requirements.txt`.
- `docker-compose.yml` -- Redis de dev ; ne pas casser.

## Tasks & Acceptance

**Execution:**
- [x] `frontend/src/exportImages.ts` -- découpe top/flop et dessin sur canvas 1080 × 1920 (titre, rang, affiche, titre du film), retourne des PNG -- critères 1 à 4
- [x] `frontend/src/Ranking.tsx` -- bouton « Exporter les images » qui télécharge les deux PNG et enregistre la mesure -- critères 1 à 3, 6
- [x] `frontend/src/session.ts`, `App.tsx` -- date d'import dans la session, reprise après rafraîchissement -- critère 6
- [x] `frontend/src/metrics.ts` -- `recordExport(sessionId, durationMs, filmCount)`, relevable en console -- critère 6
- [x] `frontend/src/exportImages.test.ts` -- matrice : 20, 3, 2 films, corrigé, partiel, mesure -- vérification
- [x] `backend/config/settings.py`, `requirements.txt` -- DEBUG éteint par défaut, `DJANGO_SECRET_KEY` et `DJANGO_ALLOWED_HOSTS` obligatoires hors DEBUG, whitenoise pour servir le frontend construit, gunicorn -- production sûre
- [x] `Dockerfile`, `.dockerignore` -- construction en deux étapes : build React, puis Python avec gunicorn servant l'API et le frontend -- critère 7
- [x] `docker-compose.prod.yml`, `.env.production.example` -- service `web` et `redis`, variables à renseigner par l'utilisateur -- critère 7
- [x] `DEPLOY.md` -- les étapes que l'utilisateur lance sur son serveur -- critère 7

**Acceptance Criteria:**
- Les 7 critères de `story-exporter-en-images.md` sont satisfaits ; le critère 7 se constate sur le serveur de l'utilisateur après sa mise en ligne.
- `docker build` aboutit et le conteneur sert l'application et l'API sur un seul port.
- Aucun secret ni domaine dans le dépôt.

## Implementation Notes

## Plan Change Log

## Review Triage Log

Passe 1 (quick) :
- medium, patch — `manage.py test` échouait sans variables d'environnement (DEBUG éteint par défaut) ; les tests n'exigent plus clé secrète ni hôtes.
- medium, patch — `DEPLOY.md` : le `curl` local de contrôle échouait sur `DisallowedHost` ; il passe l'en-tête `Host`.
- low, patch — l'événement d'export n'avait pas de nom ; champ `event: 'export'` ajouté.
- maybe-false (medium si vrai), défaut accepté — deux téléchargements enchaînés après un chargement d'affiches lent peuvent être bloqués par Safari ou Chrome ; à vérifier au navigateur (`top.png` et `flop.png` doivent arriver tous les deux).
- low, rejeté — `n = 1` : l'écran de classement n'est pas atteignable avec un seul film (moins de 2 films : pas de duels).
- low, defer — le dessin canvas (cadre par défaut, repli) n'a pas de test automatique, jsdom n'a pas de canvas ; vérification manuelle des images.

## Design Notes

- Les affiches TMDB sont chargées avec `crossOrigin = "anonymous"` pour garder le canvas exportable ; si le chargement échoue, le cadre par défaut est dessiné.
- Le flop s'affiche du meilleur au pire des 10 derniers, le dernier film du classement en bas.
- Whitenoise sert le frontend construit (`WHITENOISE_ROOT`), sans route Django en plus ; Redis reste facultatif.
- La durée est `export − importedAt` ; `importedAt` est posé au clic sur « Classer ces films ».

## Verification

**Commands:**
- `cd frontend && npm test -- --run` -- expected: tous les tests passent
- `cd frontend && npm run build && npm run lint` -- expected: aucune erreur
- `cd backend && .venv/bin/python manage.py test` -- expected: tous les tests passent
- `docker build -t film-ranking .` -- expected: l'image se construit (nécessite le démon Docker)

**Manual checks (if no CLI):**
- Sur un classement de 20 films, télécharger les deux images, les ouvrir : 9:16, ordre juste, affiches ou cadres par défaut.
- Sur ton serveur, suivre `DEPLOY.md` puis refaire import → duels → export en moins de 5 minutes.
