---
tracker_id: ""
id: 1
type: epic
title: "Un cinéphile classe ses films par duels et partage le résultat en story"
sources: ["_bmad-output/film-ranking/epic-film-ranking/prd-epic-film-ranking/prd-epic-film-ranking.md"]
companions: ["_bmad-output/film-ranking/epic-film-ranking/prd-epic-film-ranking/prd-epic-film-ranking.md"]
after: []
refined: true
status: done
risk: medium
---

# Un cinéphile classe ses films par duels et partage le résultat en story

## Description

Letterboxd sait faire des listes, pas départager des dizaines de films. Le site importe les films vus, fait choisir entre deux affiches à la fois, en déduit un classement complet, puis l'exporte en images story. Projet loisir, web mobile d'abord, sans compte.

## Outcome

Un cinéphile Letterboxd obtient un classement propre de ses films sans les départager à la main, et le partage en story ; signal de réussite : un classement de 20 films va de l'import à l'export en moins de 5 minutes.

## Requirements

- R1 (FR-01, FR-02): importer un export CSV Letterboxd, obtenir les films reconnus, et restreindre à une année de sortie.
- R2 (FR-03): importer ses films vus depuis le lien d'un profil public ; en cas d'échec, le dire et proposer le CSV.
- R3 (FR-04): importer une liste Letterboxd (CSV ou lien), sans filtre d'année.
- R4 (FR-05, FR-05b): voir avant le premier duel le nombre de duels prévu, et pouvoir le réduire avec un curseur, jusqu'à 5 duels au minimum, en voyant le nombre mis à jour et la perte de précision.
- R5 (FR-06, FR-08): choisir le gagnant entre deux affiches, voir sa progression, annuler son dernier choix, et arrêter à tout moment pour obtenir un classement partiel.
- R6 (FR-07, FR-07b): voir le classement complet et déplacer un film par glisser-déposer (souris ou tactile), avec annulation du dernier déplacement ; l'export reflète la correction.
- R7 (FR-09): télécharger deux images story 9:16, une pour le top 10 et une pour le flop 10.
- R9 (FR-11): tout le parcours fonctionne sans inscription.
- R10: mesurer le taux d'échec de l'import par lien de profil.
- R11: mesurer la part des classements démarrés (premier duel) qui vont jusqu'à l'export.
- R12: mesurer la durée import → export pour 20 films.

## Constraints

- C1: aucun stockage serveur ; l'état vit dans le navigateur.
- C2: le nombre de duels est annoncé avant de commencer et réductible avec le curseur ; plus de plafond (décision du 2026-12-02).
- C3: une liste compte au plus 200 films.

## Done when

- Un classement de 20 films va de l'import à l'export des images en moins de 5 minutes, sans compte.
- Lien de profil illisible, CSV invalide, liste de moins de 2 films, chaque cas donne un message clair et un repli, selon la table des cas du PRD.
- Le classement corrigé à la main est celui des images.
- Les trois mesures (R10, R11, R12) sont relevables.

## Boundaries

- Hors de cet epic : lien partageable (reporté), statistiques sur le classement, musique, comptes utilisateurs, stockage serveur des classements.
- Touch point : page publique Letterboxd (lecture seule, sans engagement du propriétaire) ; API TMDB gratuite (token à fournir).
- Must not change: rien n'est écrit sur Letterboxd.

## References

- prd — _bmad-output/film-ranking/epic-film-ranking/prd-epic-film-ranking/prd-epic-film-ranking.md (Requirements, Rules, Chunky story slice map)

## Notes

- Assumption: analytique minimale, voire aucune, en V1.
- Assumption: la progression survit à un rafraîchissement du navigateur (stockage local).
- Assumption: l'arrêt anticipé donne un classement partiel.
- Decision: 2026-12-02 — le curseur descend à 5 duels au minimum.
- Decision: 2026-12-02 — liste limitée à 200 films.
- Decision: 2026-12-02 — lien partageable (FR-10) repoussé, l'export n'est pas prioritaire.
- Decision: 2026-12-02 — lecture du profil Letterboxd assumée en V1, repli CSV conservé.
- Decision: 2026-12-02 — export en deux images (top 10, flop 10).
- Decision: 2026-12-02 — affiches via l'API TMDB gratuite ; la personne fournit le token.
- Parked: R8 (lien partageable, FR-10) — repoussé, sans suite avant demande ; C1 reste valable.
- Decision: 2026-12-02 — R4 à R7 et C2 sont révisés par le tri par fusion : voir le PRD à jour et `epic-fiabiliser-le-classement`. Cet epic est terminé et reste tel que livré (Elo).
