---
tracker_id: ""
id: 2
type: epic
title: "Le site public classe les films sans mauvaise affiche, sans surcharge, et reprend une partie interrompue"
sources: ["_bmad-output/film-ranking/deferred-work.md", "_bmad-output/film-ranking/epic-film-ranking/epic-film-ranking.md"]
companions: ["_bmad-output/film-ranking/epic-film-ranking/prd-epic-film-ranking/prd-epic-film-ranking.md"]
after: ["epic-film-ranking"]
refined: false
risk: high
---

# Le site public classe les films sans mauvaise affiche, sans surcharge, et reprend une partie interrompue

## Description

Comparaison avec une autre implémentation du même produit (Face-à-face, `/Users/bdubus/Documents/Projects/bestmovie`). On en reprend ce qui manque ici : mention TMDB obligatoire, protection du site public, correspondance TMDB fiable, et un tri par fusion déterministe qui remplace Elo et rend la partie rejouable.

## Outcome

Une personne qui ouvre le site public obtient les bonnes affiches, peut reprendre sa partie après un rafraîchissement, et le site respecte la licence TMDB et résiste aux abus.

## Done when

- La page À propos affiche le logo TMDB et la mention exacte.
- Un client qui dépasse le quota d'import ou de recherche TMDB est refusé avec un message clair, y compris entre plusieurs processus ; la mise en ligne refuse DEBUG actif et une SECRET_KEY par défaut.
- Un film à correspondance douteuse est signalé et corrigeable ; les films sûrs ne demandent aucun écran de plus.
- Avec un oracle qui répond selon un ordre connu, le tri par fusion rend exactement cet ordre ; annuler et reprendre donnent le même résultat qu'une partie ininterrompue.
- Un rafraîchissement ne perd ni la liste importée, ni le réglage du curseur, ni les duels joués.

## Boundaries

- Hors de cet epic : Spotify, internationalisation, Redis, lien partageable, import, filtre année, glisser-déposer et export en images (inchangés).
- Touch point : l'epic `epic-film-ranking` (terminé) ; ses exigences R4 à R7 et C2 changent de sens avec le tri par fusion, à reporter dans son PRD par John avant d'écrire les exigences ici.
- Must not change: rien n'est écrit sur Letterboxd ; aucun stockage serveur des classements (C1).

## References

- parent — _bmad-output/film-ranking/epic-film-ranking/epic-film-ranking.md (R4 à R7, C1, C2)
- companion — _bmad-output/film-ranking/epic-film-ranking/prd-epic-film-ranking/prd-epic-film-ranking.md
- source — _bmad-output/film-ranking/deferred-work.md
- reference — /Users/bdubus/Documents/Projects/bestmovie (ranking/mergeSort.ts, ranking/provisional.ts, storage/saves.ts, backend/app/ratelimit.py, components/SelecteurCandidat.tsx, screens/APropos.tsx)

## Notes

- Decision: 2026-12-02 — remplacer Elo par le tri par fusion déterministe de l'autre implémentation (choix de la personne).
- Decision: 2026-12-02 — Aperçu TMDB optionnel : seuls les films « à vérifier » et « introuvable » sont montrés (choix de la personne).
- Decision: 2026-12-02 — nouvel epic plutôt que rouvrir `epic-film-ranking` terminé (choix de Sofia, la personne ne tranchait pas).
- Decision: 2026-12-02 — Spotify, i18n et Redis écartés ; limitation de débit par le cache Django.
- Decision: 2026-12-02 — story 1 (TMDB) bâtie directement depuis son entrée, sans story détaillée : petite, critère de vérification clair (choix de la personne : « lance le dev »).
- Decision: 2026-12-02 — story 2 (abus) bâtie directement depuis son entrée ; les choix de quotas sont posés par le plan de build (choix de la personne : « ok » au lancement).
- Decision: 2026-12-02 — story 3 (correspondance TMDB) bâtie directement depuis son entrée (choix de la personne : « lance la story 3 »).
- Decision: 2026-12-02 — le curseur devient « arrêter après N duels » (5 au minimum, sans plafond) et le nombre annoncé suit le pire cas de la fusion.
- Decision: 2026-12-02 — à l'arrêt, on affiche des fourchettes de rang et les films jamais comparés.
- Decision: 2026-12-02 — l'export en images n'est proposé que si le top 10 et le flop 10 sont déterminés, sinon on propose de continuer les duels.
- Decision: 2026-12-02 — PRD de l'epic mis à jour par John (FR-05 à FR-09, nouveaux FR-12 et FR-13).
