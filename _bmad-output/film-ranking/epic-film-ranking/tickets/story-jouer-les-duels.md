---
id: 2
type: story
title: "Jouer les duels"
parent: epic-film-ranking
covers: [R4, R5, R6, R9, R11]
after: [1]
refined: true
hitl: false
risk: high
---

# Jouer les duels

## Description

L'utilisateur voit le nombre de duels prévu, peut le réduire, enchaîne les duels et obtient son classement complet ou partiel, qu'il corrige à la main.

## Requirements

1. **Budget annoncé** (R4 / FR-05, C2)
   **Given** une liste de 2 à 200 films prête à classer
   **When** l'utilisateur arrive avant le premier duel
   **Then** le site affiche « environ N duels » ; **And** N ne dépasse jamais le plafond fixé

2. **Curseur de réduction** (R4 / FR-05b)
   **Given** le budget affiché
   **When** l'utilisateur déplace le curseur
   **Then** N se met à jour, ne dépasse pas le budget prévu et ne descend pas sous 5 duels
   **And** le site avertit qu'un nombre réduit donne un classement moins précis, et le dit explicitement au minimum

3. **Duel** (R5 / FR-06)
   **Given** un duel en cours
   **When** l'utilisateur clique sur une affiche
   **Then** ce film est retenu comme gagnant, la barre de progression avance et le duel suivant apparaît

4. **Annuler le dernier choix** (R5 / FR-06)
   **Given** au moins un duel joué
   **When** l'utilisateur annule
   **Then** le duel précédent revient et son choix est effacé

5. **Classement complet** (R6 / FR-07)
   **Given** tous les duels du budget joués
   **When** le dernier choix est fait
   **Then** le classement complet s'affiche, chaque film une seule fois

6. **Arrêt anticipé** (R5 / FR-08)
   **Given** des duels en cours
   **When** l'utilisateur arrête
   **Then** il voit un classement partiel construit avec les duels déjà joués

7. **Correction par glisser-déposer** (R6 / FR-07b)
   **Given** un classement affiché
   **When** l'utilisateur déplace un film, à la souris ou au doigt
   **Then** le film reste au rang où il est déposé
   **And** sur une longue liste, l'écran défile pendant le déplacement
   **And** il peut annuler son dernier déplacement

8. **Reprise après rafraîchissement** (R5)
   **Given** des duels en cours
   **When** le navigateur est rafraîchi
   **Then** la progression est retrouvée

9. **Sans compte** (R9 / FR-11)
   **Given** un visiteur sans inscription
   **When** il joue ses duels
   **Then** aucune connexion n'est demandée et rien n'est stocké côté serveur

10. **Mesure du premier duel** (R11)
    **Given** un classement démarré
    **When** le premier duel est joué
    **Then** un événement « premier duel » est enregistré une seule fois par classement, relevable pour le calcul de la part qui va jusqu'à l'export

## Boundaries

- Hors de cette story : import, export, lien partageable.
- Must not change: la liste importée par la story 1 n'est pas modifiée.

## References

- parent — _bmad-output/film-ranking/epic-film-ranking/epic-film-ranking.md (Requirements, Constraints, Done when)
- prd — _bmad-output/film-ranking/epic-film-ranking/prd-epic-film-ranking/prd-epic-film-ranking.md (Rules, edge cases and failure modes)

## Notes

- Assumption: la progression est conservée localement (stockage du navigateur) ; l'algorithme de choix des duels est laissé à la conception technique.
- Risk high: vérifier au-delà des critères qu'un classement partiel est cohérent (aucun film perdu ou doublé) et que le glisser-déposer marche réellement au tactile sur mobile.
