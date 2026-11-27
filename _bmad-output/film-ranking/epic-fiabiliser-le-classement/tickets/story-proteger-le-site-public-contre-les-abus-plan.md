---
title: 'Protéger le site public contre les abus'
type: feature
ticket: '2'
created: '2026-12-02'
status: built
baseline_revision: '1a5e2e79990971a632c8f069723e08915e7c1dfe'
route: oneshot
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

**Problem:** les deux routes d'import (CSV et lien Letterboxd) déclenchent jusqu'à 200 appels TMDB et des lectures Letterboxd sans aucun quota ; derrière un proxy, toutes les personnes partageraient la même adresse vue par Django.

**Approach:** une limitation par adresse en fenêtre fixe, comptée dans le cache Django (partagé entre processus quand `REDIS_URL` est posé, déjà le cas en production), appliquée aux deux routes d'import ; l'adresse vient de `X-Forwarded-For` seulement si `TRUST_PROXY=1`. Au-delà du quota : réponse 429 au format d'erreur existant, avec un message clair. Quota par défaut 10 imports / 10 min par adresse, réglable (`RATE_IMPORT`, `RATE_IMPORT_WINDOW`, 0 = illimité). Le durcissement SECRET_KEY / ALLOWED_HOSTS / DEBUG est déjà dans `settings.py` : on y ajoute seulement le refus des clés d'exemple en production.

**Never:** pas de nouvelle infrastructure (le cache Django suffit) ; pas de recherche TMDB manuelle (elle n'existe pas ici, c'est la story 3) ; aucune adresse conservée au-delà de la fenêtre.

</frozen-after-approval>

## Implementation Notes

Oneshot : ~90 lignes. Constats de l'investigation : `settings.py` refuse déjà un démarrage sans clé ni hôtes hors DEBUG, et DEBUG est éteint par défaut, donc la dette « durcir » de `deferred-work.md` est en grande partie périmée ; Redis est déjà dans `docker-compose.prod.yml` et sert de cache Django.

## Verification

**Commands:**
- `cd backend && .venv/bin/python manage.py test` -- expected: tous les tests passent

## Review Triage Log

Revue en sous-agent non lancée (non demandée) ; relecture en ligne. Écart noté : la dette « durcir DEBUG/SECRET_KEY/ALLOWED_HOSTS » de `deferred-work.md` était déjà traitée dans `settings.py` ; seul le refus des clés d'exemple a été ajouté.
