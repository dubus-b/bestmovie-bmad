---
title: 'Jouer les duels'
type: feature
ticket: '2'
created: '2026-12-02'
status: built
baseline_revision: 'b276d04db7b7cb19910a86c6ac8b9fea040a9d26'
route: full
route_source: auto
risk: high
review: quick
review_source: pinned
lenses_ran: []
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Après l'import, l'utilisateur a une liste de films mais aucun moyen de la classer : ni budget de duels, ni duels, ni classement à corriger.

**Approach:** Tout se passe dans le navigateur, sans serveur. Après l'import, un bouton lance le classement : écran de budget avec curseur, duels enchaînés, puis classement complet ou partiel, corrigeable par glisser-déposer. La session est conservée localement. Les 10 critères de la story font foi.

## Boundaries & Constraints

**Decisions (2026-12-02) :** une liste compte au plus 200 films (limite de l'epic, inchangée) ; l'utilisateur réduit le nombre de duels avec un curseur, jusqu'à 5 au minimum et jamais au-dessus du budget annoncé. Le plafond de 100 duels du budget est une valeur par défaut choisie par le build, parce que l'epic exige un plafond sans le chiffrer : une seule constante (`MAX_DUELS`) à changer si l'utilisateur en veut un autre.

**Always:** tout dans le navigateur (aucune route serveur ajoutée) ; budget = min(100, ⌈n·log₂n − n⌉) au moins 1, annoncé « environ N duels » avant le premier duel ; minimum du curseur = min(5, budget) ; chaque film apparaît une seule fois dans tout classement, complet ou partiel ; l'état d'une session (films, budget, duels, ordre corrigé) est repris après un rafraîchissement ; l'événement « premier duel » n'est enregistré qu'une fois par session.

**Never:** export, images, lien partageable (story 3 ou repoussé) ; modifier la liste importée ; appeler le serveur pendant les duels ; stocker quoi que ce soit côté serveur.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Budget | 20 films | « environ 67 duels », jamais plus de 100 | n/a |
| Longue liste | 200 films | budget 100 | n/a |
| Curseur | budget 67 | de 5 à 67, N mis à jour, avertissement de précision réduite ; au minimum, avertissement explicite | n/a |
| Très petite liste | 2 films | budget 1, curseur fixé à 1 | moins de 2 films : pas de duels, message |
| Duel et progression | duel en cours | clic = gagnant retenu, progression avance, duel suivant | n/a |
| Annulation | ≥ 1 duel joué | duel précédent revient, choix effacé | rien à annuler : bouton désactivé |
| Fin des duels | budget épuisé | classement complet, chaque film une fois | n/a |
| Arrêt anticipé | duels en cours | classement partiel, chaque film une fois | aucun duel joué : ordre de départ |
| Déplacement | classement affiché | film au rang déposé, annulation du dernier déplacement | n/a |
| Rafraîchissement | duels ou classement en cours | session retrouvée | stockage illisible : retour à l'import |

</frozen-after-approval>

## Code Map

Tout est dans `frontend/src` ; rien côté `backend/`.
- `films.ts` -- type `Film`, `filterByYear`, `availableYears` ; à réutiliser, ne pas changer.
- `App.tsx` -- état d'import (`films`, `kind`, `year`) ; y ajouter le bouton « Classer ces films » (films filtrés) et le basculement vers le parcours de classement ; ne pas casser l'import existant.
- `metrics.ts` -- stockage local d'événements ; y ajouter l'événement « premier duel » sur le même modèle.
- `index.css` -- styles mobile d'abord.
- `App.test.tsx` -- modèle des tests Vitest + Testing Library.

## Tasks & Acceptance

**Execution:**
- [x] `frontend/package.json` -- ajouter `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities` -- glisser-déposer souris et tactile avec défilement automatique
- [x] `frontend/src/duel.ts` -- fonctions pures : `budgetFor(n)`, `minBudget(budget)`, `nextPair(state)`, `ranking(state)` -- critères 1, 2, 3, 5, 6
- [x] `frontend/src/session.ts` -- sauvegarde, lecture et effacement de la session dans localStorage, tolérant à un contenu illisible -- critère 8
- [x] `frontend/src/metrics.ts` -- `recordFirstDuel(sessionId)`, une seule fois par session, relevable en console -- critère 10
- [x] `frontend/src/Setup.tsx` -- budget « environ N duels », curseur, avertissements, bouton de départ -- critères 1, 2
- [x] `frontend/src/Duels.tsx` -- duel, progression, annulation, arrêt anticipé -- critères 3, 4, 6
- [x] `frontend/src/Ranking.tsx` -- classement complet ou partiel, glisser-déposer avec défilement automatique, annulation du dernier déplacement -- critères 5, 7
- [x] `frontend/src/App.tsx`, `index.css` -- bouton de lancement, enchaînement import → budget → duels → classement, reprise de session -- critères 8, 9
- [x] `frontend/src/duel.test.ts`, `frontend/src/Duels.test.tsx` -- une vérification par ligne de la matrice, dont un test aléatoire : pour des suites de duels quelconques, le classement contient chaque film une seule fois -- vérification du risque élevé

**Acceptance Criteria:**
- Les 10 critères de `story-jouer-les-duels.md` sont satisfaits.
- Aucune requête réseau n'est émise après l'import.
- La liste importée n'est jamais modifiée ; seul l'ordre du classement l'est.

## Implementation Notes

- 2026-12-02, à la demande de l'utilisateur : plafond de 100 duels supprimé après la revue. Budget = ⌈n·log₂n − n⌉ (47 films : 215 ; 200 films : 1 329) ; la validation de session compare au budget calculé. Ce choix remplace la mention du plafond dans le bloc gelé.

## Plan Change Log

## Review Triage Log

Passe 1 (quick) :
- medium, patch — le dernier choix de duel ne s'annulait plus depuis le classement (critère 4) ; bouton « Annuler le dernier choix de duel », affiché tant qu'aucun déplacement manuel n'a eu lieu.
- medium, patch — message « moins de 2 films » sans test d'interface ; test ajouté.
- low, patch — affiches du classement chargées sans `loading="lazy"` ; ajouté.
- medium, défaut accepté — `onDragEnd` non testé automatiquement (jsdom ne simule pas le glisser) ; couvert par `moveFilm` et par la vérification manuelle tactile.
- low, defer — le curseur réduit puis un rafraîchissement pendant l'écran de budget revient au budget plein ; la liste importée n'est pas reprise après « Retour à l'import » ; `isSession` ne recoupe pas budget et nombre de films.
- false/low, rejeté — recalcul de `nextPair` à chaque rendu (rapide à 200 films), événements « premier duel » non élagués (un par session), balisage d'affiche dupliqué.

## Design Notes

- Algorithme : chaque film part d'une note de 1000 (méthode Elo, K = 32). `nextPair` choisit parmi les films les moins joués les deux dont les notes sont les plus proches, sans répéter un duel déjà joué tant qu'il reste une autre paire. `ranking` se recalcule toujours depuis la liste des duels, ce qui rend l'annulation triviale : retirer le dernier duel. Égalités départagées par le nombre de victoires, puis par l'ordre de départ.
- Un classement partiel utilise le même calcul ; les films jamais joués gardent la note de départ et restent au milieu.
- L'ordre corrigé à la main est stocké à part des duels ; l'annulation d'un déplacement garde la pile des ordres précédents.
- Session : `{id, films, budget, chosen, duels[], phase, manualOrder, moves[]}` sous une seule clé de localStorage.
- Un nouvel import efface la session précédente.

## Verification

**Commands:**
- `cd frontend && npm test -- --run` -- expected: tous les tests passent
- `cd frontend && npm run build` -- expected: build sans erreur
- `cd frontend && npm run lint` -- expected: aucune erreur

**Manual checks (if no CLI):**
- Sur un navigateur (mobile ou émulation tactile) : importer 20 films, jouer, arrêter, déplacer un film au doigt dans une longue liste et vérifier le défilement automatique, rafraîchir la page.
- Console : `localStorage` ne contient qu'un événement « premier duel » par session.
