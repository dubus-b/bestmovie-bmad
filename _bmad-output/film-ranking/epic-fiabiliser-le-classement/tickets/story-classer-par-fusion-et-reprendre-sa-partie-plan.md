---
title: 'Classer par fusion et reprendre sa partie'
type: feature
ticket: '4'
created: '2026-12-02'
status: built
baseline_revision: 'b4f3c87c090e8182f6c3ae4ba75997edd5c1a91d'
route: full
route_source: auto
risk: high
review: none
review_source: pinned
lenses_ran: []
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** le classement Elo ne donne ni ordre exact, ni partie rejouable, ni reprise fiable : l'état stocké (`budget`, `duels`) peut être incohérent et le nombre de duels annoncé est une estimation.

**Approach:** remplacer Elo par un tri par fusion interactif déterministe porté de l'autre implémentation (`bestmovie/frontend/src/ranking`), les films étant désignés par leur indice. L'état d'une partie = une graine + le journal des réponses ; tout le reste (prochain duel, fourchettes, classement) se recalcule en rejouant le journal. Les fourchettes de rang sont calculées sur tous les films de la partie. Le budget annoncé est le pire cas exact de la fusion ; le curseur devient « arrêter après N duels ».

**Boundaries & Constraints**

**Always:** les 12 critères de la story ; ids de films = indices 0..n-1 ; une partie enregistrée illisible (journal incohérent, curseur hors bornes, ancien format Elo) est ignorée avec un message, sans bloquer l'import ; « déterminé » = chaque rang du top et du flop est tenu par un film qui n'a plus qu'un seul rang possible sur les n films ; reprendre les duels depuis la vue d'arrêt remet le curseur au maximum.

**Never:** ne pas toucher à l'import, à la correspondance TMDB, au dessin des images (`exportImages.ts` hors ses entrées), à la page À propos, ni aux mesures de l'import ; ne pas migrer les anciennes parties Elo ; ne pas restaurer la liste importée après rafraîchissement sur l'écran d'import (dette gardée).

## I/O & Edge-Case Matrix

| Scénario | Entrée / état | Comportement | Erreur |
|----------|---------------|--------------|--------|
| Oracle | 20 films, réponses selon un ordre connu | classement = cet ordre, ≤ 69 duels | — |
| Annuler | journal de k réponses, annulation | état identique à k-1 réponses | bouton désactivé à 0 |
| Arrêt à 10 duels | 20 films | fourchettes sur 20 films, non-comparés à part, pas de glisser-déposer, export désactivé | — |
| Arrêt au curseur | curseur 30 < 69, 30e duel joué | vue d'arrêt automatique, « Reprendre » possible | — |
| Rafraîchissement | setup, duels ou classement | même écran, même duel, curseur gardé | — |
| Session illisible | journal incohérent, ancien Elo, curseur hors bornes | ignorée, message, import utilisable | message « Ta partie enregistrée n'a pas pu être reprise. » |
| 2 films | 1 duel au maximum | curseur fixé à 1 | — |

</frozen-after-approval>

## Code Map

- `frontend/src/ranking/mergeSort.ts` -- neuf, porté de B, `Id = number` : `newGame`, `step`, `answer`, `undo`, `worstCaseDuels`, `decidedDuels`.
- `frontend/src/ranking/provisional.ts` -- neuf, porté de B mais fourchettes sur n films ; ajoute `topFlopReady` et `orderForExport`.
- `frontend/src/ranking/budget.ts` -- neuf : `MIN_SLIDER`, `minBudget`, `moveFilm` (repris de `duel.ts`).
- `frontend/src/duel.ts`, `frontend/src/duel.test.ts` -- supprimés (Elo).
- `frontend/src/session.ts` -- session = `id, films, seed, chosen, journal, phase, manualOrder, moves, importedAt` ; validation par rejeu ; `loadSession` renvoie `{ session, discarded }`.
- `frontend/src/App.tsx` -- nouvelle session au clic « Classer ces films » (graine aléatoire), message de partie ignorée, curseur enregistré à chaque changement.
- `frontend/src/Setup.tsx` -- « jusqu'à N duels », curseur 5..N, valeur enregistrée dans la session.
- `frontend/src/Duels.tsx` -- duel par rejeu, flèches ← →, progression, annuler, arrêter, panneau « Classement provisoire ».
- `frontend/src/Ranking.tsx` -- vue complète (glisser-déposer, inchangée) ou vue d'arrêt (fourchettes, non-comparés, « Reprendre les duels », export gelé sauf top et flop déterminés).
- `frontend/src/Duels.test.tsx`, `frontend/src/App.test.tsx`, tests `ranking/*.test.ts` -- à réécrire ou ajouter.
- `frontend/src/exportImages.ts` -- inchangé (reçoit un `order` complet).

## Tasks & Acceptance

**Execution:**
- [ ] `ranking/mergeSort.ts`, `ranking/provisional.ts`, `ranking/budget.ts` + tests (oracle jusqu'à 200 films, rejeu, annulation, paires jamais reposées, fourchettes sur n, `topFlopReady`) -- cœur déterministe
- [ ] `session.ts` + tests -- format, validation par rejeu, session ignorée et signalée
- [ ] `Setup.tsx`, `App.tsx` -- budget annoncé, curseur enregistré, nouvelle partie, message de partie ignorée
- [ ] `Duels.tsx` -- rejeu, flèches, arrêt, classement provisoire en direct
- [ ] `Ranking.tsx` -- vue complète et vue d'arrêt, export conditionné, reprise des duels
- [ ] Supprimer `duel.ts`/`duel.test.ts`, mettre à jour `Duels.test.tsx` et `App.test.tsx`

**Acceptance Criteria:**
- Les 12 critères de la story sont prouvés par un test ou, pour le dessin des images et le toucher, par une vérification manuelle notée dans Implementation Notes.
- Un oracle sur 200 films rend l'ordre exact en au plus `worstCaseDuels(200)` duels.

## Implementation Notes

Implémenté directement, sans sous-agent. Écarts : `Provisional.tsx` ajouté (partagé entre le panneau de duels et la vue d'arrêt) ; `loadSession` renvoie `{ session, discarded }` ; une partie en phase « setup » avec des réponses est jugée incohérente. Tests : 58 au total, dont l'oracle jusqu'à 200 films, le rejeu et l'annulation, les fourchettes sur n films, top et flop déterminés, la reprise après rafraîchissement (réglage, duel, classement), et quatre cas de partie illisible (JSON, journal, curseur, ancien Elo). Non vérifié dans un navigateur : le toucher, le rendu des écrans et le dessin des images.

## Plan Change Log

## Design Notes

L'ordre gauche/droite d'un duel est tiré de la graine et du rang du duel (stable à la reprise). `worstCaseDuels(20)` = 69. Fourchette d'un film : `min = nombre de films qui le battent (par transitivité) + 1`, `max = n − nombre de films qu'il bat`. Un film jamais comparé n'a ni rang ni fourchette affichés.

## Verification

**Commands:**
- `cd frontend && npx vitest run && npm run lint && npm run build` -- expected: sans erreur

**Manual checks:**
- Dans le navigateur : 20 films, jouer quelques duels aux flèches, rafraîchir, arrêter, reprendre, finir, exporter ; vérifier à l'œil l'écran de réglage et la vue d'arrêt.

## Review Triage Log

Revue en sous-agent non lancée (non demandée) ; relecture en ligne. Aucun écart relevé. Risque résiduel : « déterminé » n'est atteint qu'à la fin des duels avec un tri par fusion, l'export anticipé sera donc rare (annoncé dans la story).
