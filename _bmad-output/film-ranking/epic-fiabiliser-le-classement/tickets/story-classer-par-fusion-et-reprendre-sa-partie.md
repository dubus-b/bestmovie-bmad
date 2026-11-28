---
id: 4
type: story
title: "Classer par fusion et reprendre sa partie"
parent: epic-fiabiliser-le-classement
covers: [R4, R5, R6, R7, R8, R9]
after: []
refined: true
hitl: false
risk: high
---

# Classer par fusion et reprendre sa partie

## Description

Le tri par fusion déterministe remplace Elo : la partie se rejoue depuis son journal de réponses, survit à un rafraîchissement, montre un classement provisoire en fourchettes de rang et se pilote aux flèches ← →. L'export en images n'est proposé que si le top 10 et le flop 10 sont déterminés.

## Requirements

Les exemples chiffrés prennent 20 films : le tri par fusion en pose au plus 69.

1. **Budget annoncé et curseur** (R4)
   **Given** 20 films prêts à être classés
   **When** la personne ouvre l'écran de réglage
   **Then** le site annonce « jusqu'à 69 duels » et propose un curseur de 5 à 69, réglé par défaut sur 69
   **And** en dessous de 69, un message dit que moins de duels donne des fourchettes de rang et des films jamais comparés
   **And** réglé à 5, un avertissement dit que très peu de films seront départagés.

2. **Classement exact avec un oracle** (R5, R6)
   **Given** un ordre de référence connu pour 20 films et des réponses données selon cet ordre
   **When** tous les duels sont joués
   **Then** le classement obtenu est exactement cet ordre
   **And** le nombre de duels posés ne dépasse pas 69, pour toute graine.

3. **Déterminisme, annulation, paires jamais reposées** (R5)
   **Given** une partie avec un journal de réponses
   **When** elle est rejouée depuis ce journal, ou quand la personne annule son dernier choix
   **Then** le prochain duel et le classement sont ceux de la même partie jouée sans cette dernière réponse
   **And** aucune paire déjà tranchée n'est posée une seconde fois.

4. **Choix au clavier, au clic et au toucher** (R5)
   **Given** un duel affiché
   **When** la personne appuie sur ← ou →, ou clique ou touche une affiche
   **Then** le film de gauche (←) ou de droite (→), ou celui touché, gagne et le duel suivant s'affiche
   **And** la barre de progression montre les duels joués sur le maximum choisi.

5. **Arrêt anticipé** (R5)
   **Given** 20 films et 10 duels joués
   **When** la personne arrête les duels
   **Then** chaque film comparé a un rang ou une fourchette de rangs (par exemple « 3–5 ») calculée sur les 20 films
   **And** les films jamais comparés sont listés à part
   **And** aucun film ne peut être déplacé à la main
   **And** un bouton « Reprendre les duels » ramène au même duel que celui qui avait été laissé.

6. **Arrêt au nombre choisi** (R4, R5)
   **Given** un curseur réglé sur 30 duels pour 20 films
   **When** le 30e duel est joué
   **Then** la vue d'arrêt anticipé s'affiche d'elle-même, avec la possibilité de reprendre les duels.

7. **Classement complet et correction à la main** (R6)
   **Given** tous les duels joués
   **When** la personne déplace un film par glisser-déposer
   **Then** le film garde son nouveau rang, et « Annuler le dernier déplacement » le remet où il était.

8. **Export seulement si top et flop sont déterminés** (R7)
   **Given** un classement arrêté tôt où le top 10 ou le flop 10 n'est pas déterminé
   **When** la personne regarde les actions
   **Then** l'export en images est désactivé, avec un message qui dit pourquoi et un bouton pour continuer les duels
   **And** avec le classement complet, l'export produit deux images 9:16 qui reflètent le classement corrigé à la main.

9. **Reprise après rafraîchissement** (R8)
   **Given** une partie à 7 duels jouées et un curseur réglé sur 12
   **When** la personne rafraîchit la page, que ce soit sur l'écran de réglage, en plein duel ou sur le classement
   **Then** elle retrouve le même écran, avec le même duel affiché, les 7 duels joués et le curseur à 12
   **And** les duels déjà joués ne sont jamais reposés.

10. **Partie enregistrée illisible** (R8)
    **Given** une partie enregistrée dont le journal est incohérent, dont le curseur sort des bornes ou qui date de l'ancien classement Elo
    **When** la page se charge
    **Then** elle est ignorée, un message dit que la partie n'a pas pu être reprise, et l'écran d'import reste utilisable.

11. **Classement provisoire en direct** (R9)
    **Given** une partie en cours de duels
    **When** la personne ouvre le classement provisoire
    **Then** elle voit chaque film comparé avec son rang ou sa fourchette, et les films pas encore comparés à part
    **And** après la première réponse, exactement deux films apparaissent comme comparés.

12. **Mesures conservées** (R11 de l'epic terminé)
    **Given** une partie nouvelle
    **When** le premier duel est joué puis, plus tard, l'export est fait
    **Then** le premier duel n'est compté qu'une fois même après un rafraîchissement, et l'export reste compté avec la durée import → export.

## Constraints

- La liste est limitée à 200 films : le maximum annoncé pour 200 films est celui du tri par fusion pour 200.
- Le classement provisoire calcule ses fourchettes sur tous les films de la partie, pas seulement ceux déjà comparés.

## Boundaries

- Ne change pas : l'import (CSV, profil, liste, filtre d'année), la correspondance TMDB, le dessin des images story, la page À propos, les mesures de l'import.
- Une liste importée n'est pas restaurée après un rafraîchissement sur l'écran d'import : reste dans `deferred-work.md`.
- Les parties enregistrées avec Elo ne sont pas migrées : elles sont ignorées.

## References

- parent — _bmad-output/film-ranking/epic-fiabiliser-le-classement/epic-fiabiliser-le-classement.md (R4 à R9, C1, C2, C4)
- prd — _bmad-output/film-ranking/epic-film-ranking/prd-epic-film-ranking/prd-epic-film-ranking.md (FR-05 à FR-09, FR-12, FR-13)
- source — _bmad-output/film-ranking/deferred-work.md (reprise du curseur et de la liste, validation de session)
- reference — /Users/bdubus/Documents/Projects/bestmovie/frontend/src/ranking (mergeSort.ts, provisional.ts, tests), lecture seule

## Notes

- Assumption: les parties enregistrées avec Elo sont abandonnées, pas converties.
- Assumption: « déterminé » veut dire qu'un film du top (ou du flop) n'a plus qu'un seul rang possible sur l'ensemble de la partie. Avec un tri par fusion, cela arrive presque seulement vers la fin des duels : l'export anticipé sera rare.
- Open question: aucune sur le produit ; le choix de l'écran pour le classement provisoire (panneau, volet ou page) est laissé au builder, dans le style des écrans existants.
- Un contrôle de plus que les critères (risque élevé) : un oracle sur 200 films doit rendre l'ordre exact en au plus le maximum annoncé pour 200 films.
