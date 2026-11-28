---
tracker_id: ""
id: 2
type: epic
title: "Le site public classe les films sans mauvaise affiche, sans surcharge, et reprend une partie interrompue"
sources: ["_bmad-output/film-ranking/epic-film-ranking/prd-epic-film-ranking/prd-epic-film-ranking.md", "_bmad-output/film-ranking/deferred-work.md", "_bmad-output/film-ranking/epic-film-ranking/epic-film-ranking.md"]
companions: ["_bmad-output/film-ranking/epic-film-ranking/prd-epic-film-ranking/prd-epic-film-ranking.md"]
after: ["epic-film-ranking"]
refined: true
risk: high
---

# Le site public classe les films sans mauvaise affiche, sans surcharge, et reprend une partie interrompue

## Description

Comparaison avec une autre implémentation du même produit (Face-à-face, `/Users/bdubus/Documents/Projects/bestmovie`). On en reprend ce qui manque ici : mention TMDB obligatoire, protection du site public, correspondance TMDB fiable, et un tri par fusion déterministe qui remplace Elo et rend la partie rejouable.

## Outcome

Une personne qui ouvre le site public obtient les bonnes affiches, peut reprendre sa partie après un rafraîchissement, et le site respecte la licence TMDB et résiste aux abus.

## Requirements

- R1 (licence TMDB): une page À propos accessible depuis l'accueil montre le logo TMDB et la mention « This product uses the TMDB API but is not endorsed or certified by TMDB. ».
- R2 (abus): les imports sont limités par adresse, avec un message clair au-delà du quota, et la mise en ligne refuse une configuration de développement.
- R3 (correspondance TMDB): chaque film est classé sûr, à vérifier ou introuvable ; seuls les cas à vérifier sont montrés, avec jusqu'à 5 candidats, pour être corrigés.
- R4 (FR-05, FR-05b): avant le premier duel, le site annonce le nombre maximal de duels du tri par fusion ; la personne peut choisir de s'arrêter après N duels, de 5 au minimum au maximum annoncé, sans plafond.
- R5 (FR-06, FR-08): la personne choisit le gagnant au clic, au toucher ou aux flèches ← →, voit sa progression, annule son dernier choix, et peut arrêter à tout moment pour voir un rang ou une fourchette de rangs par film comparé et la liste des films jamais comparés ; une paire tranchée n'est jamais reposée ; elle peut reprendre les duels.
- R6 (FR-07, FR-07b): quand tous les duels sont joués, la personne voit le classement complet et déplace un film par glisser-déposer avec annulation du dernier déplacement.
- R7 (FR-09): l'export en deux images story n'est proposé que si le top 10 et le flop 10 sont déterminés ; sinon le site propose de continuer les duels.
- R8 (FR-12): après un rafraîchissement, la partie reprend avec la liste importée, le réglage du curseur et les duels joués ; une partie enregistrée incohérente est ignorée avec un message.
- R9 (FR-13): pendant les duels, la personne voit le classement provisoire en fourchettes de rang et les films pas encore comparés.

## Constraints

- C1: aucun stockage serveur du classement ; l'état d'une partie vit dans le navigateur et se résume à l'ordre de départ (graine) et au journal des réponses.
- C2: le tri est déterministe : à journal égal, même prochain duel et mêmes fourchettes ; annuler ou reprendre revient à rejouer le journal.
- C3: les compteurs de limitation passent par le cache Django, sans nouvelle infrastructure.
- C4: une liste compte au plus 200 films (hérité de l'epic terminé).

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
