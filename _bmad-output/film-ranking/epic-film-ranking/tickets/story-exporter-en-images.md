---
id: 3
type: story
title: "Exporter en images"
parent: epic-film-ranking
covers: [R7, R9, R12]
after: [2]
refined: true
hitl: true
risk: medium
---

# Exporter en images

## Description

L'utilisateur télécharge deux images story, une pour son top 10 et une pour son flop 10, et le site est mis en ligne par une personne sur son serveur Docker, avec les fichiers préparés ici.

## Requirements

1. **Image top 10** (R7 / FR-09)
   **Given** un classement affiché, complet ou partiel, corrigé ou non
   **When** l'utilisateur exporte
   **Then** il télécharge une image 9:16 avec son top 10, dans l'ordre du classement affiché

2. **Image flop 10** (R7 / FR-09)
   **Given** le même classement
   **When** l'utilisateur exporte
   **Then** il télécharge une seconde image 9:16 avec son flop 10, le dernier film en bas

3. **Classement corrigé** (R7)
   **Given** un film déplacé à la main
   **When** l'utilisateur exporte
   **Then** les deux images reflètent ce déplacement

4. **Petite liste** (R7)
   **Given** un classement de moins de 20 films
   **When** l'utilisateur exporte
   **Then** les images se génèrent sans rang vide et sans film en double entre top et flop

5. **Sans compte** (R9 / FR-11)
   **Given** un visiteur sans inscription
   **When** il exporte
   **Then** aucune connexion n'est demandée, du fichier jusqu'au téléchargement

6. **Mesure de durée** (R12)
   **Given** un classement de 20 films
   **When** l'utilisateur exporte
   **Then** la durée entre l'import et l'export est enregistrée dans le navigateur, relevable, et un événement « export » est émis

7. **Parcours en ligne** (Done when de l'epic)
   **Given** le site déployé
   **When** une personne fait l'import, les duels et l'export de 20 films
   **Then** le parcours aboutit aux deux images en moins de 5 minutes

## Boundaries

- Hors de cette story : lien partageable (repoussé).
- Must not change: le classement affiché n'est pas modifié par l'export.

## References

- parent — _bmad-output/film-ranking/epic-film-ranking/epic-film-ranking.md (Requirements, Constraints, Done when)
- prd — _bmad-output/film-ranking/epic-film-ranking/prd-epic-film-ranking/prd-epic-film-ranking.md (Rules, edge cases and failure modes)

## Notes

- Assumption: le déploiement de l'ensemble du site se fait dans cette story, sans choix d'hébergeur arrêté ; il sera fixé avant de construire.
