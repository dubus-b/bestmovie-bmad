---
title: 'Mentionner TMDB sur le site'
type: feature
ticket: '1'
created: '2026-12-02'
status: built
baseline_revision: 'bd009a8a4b64cac0c36aa0849b817b2b030c7040'
route: oneshot
route_source: auto
risk: low
review: none
review_source: pinned
lenses_ran: []
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** le site utilise l'API TMDB (affiches) sans la mention exigée par la licence TMDB.

**Approach:** une page À propos, atteinte par un lien en pied de page, affiche le logo TMDB et la phrase exacte « This product uses the TMDB API but is not endorsed or certified by TMDB. », avec un retour vers l'écran d'où l'on vient. Pas de routeur : un état local dans `App.tsx`, comme le reste du front.

</frozen-after-approval>

## Implementation Notes

Oneshot : ~80 lignes, un composant neuf, un état et un lien dans `App.tsx`, un test. Référence lue (sans copie) : `bestmovie/frontend/src/screens/APropos.tsx` ; le logo `tmdb-logo.svg` est l'actif officiel TMDB.

## Verification

**Commands:**
- `cd frontend && npx vitest run` -- expected: tous les tests passent
- `cd frontend && npm run lint && npm run build` -- expected: sans erreur

## Review Triage Log

Revue en sous-agent non lancée (non demandée) ; relecture du diff en ligne : l'état (`films`, `session`) vit dans `App`, donc ouvrir À propos au milieu d'un import ou d'une partie ne perd rien. Aucun écart relevé.
