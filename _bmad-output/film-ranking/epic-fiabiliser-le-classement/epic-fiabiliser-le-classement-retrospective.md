---
epic: epic-fiabiliser-le-classement
date: 2026-12-02
verdict: rejected
criteria: declared
headless: false
---

# Rétrospective : epic-fiabiliser-le-classement

## Epic summary

Les quatre stories sont à l'état `built` (finies par le build, pas encore marquées terminées) : aucune n'est en attente (`pending_tickets` vide).

| Story | Plan | Plage | Commits |
|---|---|---|---|
| 1. Mentionner TMDB | `story-mentionner-tmdb-sur-le-site-plan.md` | `bd009a8..1a5e2e7` (5 fichiers, +53) | `148fe1d` |
| 2. Protéger contre les abus | `story-proteger-le-site-public-contre-les-abus-plan.md` | `1a5e2e7..5690a39` (6 fichiers, +117 −1) | `b48c10a` |
| 3. Fiabiliser la correspondance | `story-fiabiliser-la-correspondance-des-affiches-plan.md` | `5690a39..b4f3c87` (10 fichiers, +276 −17) | `c6ad135` |
| 4. Classer par fusion | `story-classer-par-fusion-et-reprendre-sa-partie-plan.md` | `b4f3c87..HEAD` (15 fichiers, +792 −315) | `1fa27be` |

Plages déduites des `baseline_revision` des plans ; la dernière va à `HEAD` (déduite). Des commits de documentation (`97758ed`, `b4f3c87`) tombent dans la plage de la story 3.

Inventaire : fichier de l'epic, `tickets.toml`, quatre plans, une story détaillée (la 4), le PRD de l'epic (compagnon), `deferred-work.md`. **Absent** : journaux de session (leçons de process limitées à ce que montrent les plans et l'historique git) ; aucune rétrospective précédente.

## Findings

| # | Constat | Source | Gravité | Disposition |
|---|---|---|---|---|
| F1 | Quand le cache Redis est coupé, les deux routes d'import répondent 500 : `cache.incr` renvoie `None` (le cache ignore les pannes Redis) et `count <= limit` plante. Reproduit avec `REDIS_URL` pointant vers un port fermé. Le reste du site est prévu pour fonctionner sans Redis. | `backend/films/ratelimit.py:33`, `backend/config/settings.py` (`IGNORE_EXCEPTIONS`) | élevée | **fix now** |
| F2 | Le critère « la mise en ligne refuse DEBUG actif » n'est pas tenu à la lettre : `settings.py` refuse la clé d'exemple, les hôtes vides, mais accepte `DJANGO_DEBUG=1` partout (DEBUG est seulement éteint par défaut). | epic « Done when » ligne 2 ; `backend/config/settings.py` ; plan de la story 2 (Notes) | moyenne | **réconcilier la spec** (ou ajouter un contrôle) |
| F3 | Le critère « un rafraîchissement ne perd pas la liste importée » n'est pas tenu : la liste importée n'est pas restaurée après rafraîchissement sur l'écran d'import (écarté dans les limites de la story 4). | epic « Done when » dernière ligne ; story 4 « Boundaries » | moyenne | **réconcilier la spec** ou **différer** avec une entrée dans `deferred-work.md` |
| F4 | Aucune des quatre stories n'a eu de revue indépendante (`review: none`), y compris la plus risquée ; F1 est du genre qu'une revue trouve. | frontmatter des quatre plans | moyenne | leçon de process (ci-dessous) |
| F5 | Quatre lignes de `deferred-work.md` sont résolues et y figurent encore : relance sans l'année, durcissement de `settings.py` (déjà fait avant l'epic), reprise du curseur et de la liste, validation de session. | `_bmad-output/film-ranking/deferred-work.md` | faible | **différer** (nettoyage par Sofia) |
| F6 | Les films « introuvable » ne sont pas corrigeables (pas de recherche manuelle). Consigné au moment de la story 3. | `deferred-work.md` (ajout de `c6ad135`) | faible | **accepté** pour l'instant |
| F7 | Non vérifiés en réel : deux processus partageant le quota, `TRUST_PROXY` avec un vrai en-tête, toucher, glisser-déposer, flèches, dessin des images. | plans (Implementation Notes) | faible | **différer** : test manuel |
| F8 | Le quota compte aussi les requêtes invalides et une fenêtre fixe autorise une salve double à la frontière de deux fenêtres. | `backend/films/ratelimit.py:25-33` | faible | **accepté** (loisir) |

## Behavior verification

Exercé sur l'application lancée en local (Django + Vite, token TMDB réel, Redis en marche) :
- Import CSV de 4 films : Heat 1995 et Dune 2021 → « sûr » avec affiche ; Annette (année décalée d'un an) → « à vérifier » avec 1 candidat ; film inventé → « introuvable » sans affiche.
- Quota : 10 imports acceptés, les suivants refusés en 429 avec `Retry-After` (353 s) et le message prévu.
- Panne de Redis : reproduit F1 (voir ci-dessus).

Pas exercé : l'interface dans un navigateur (duels, reprise, arrêt anticipé, export, page À propos). J'ai effacé ensuite la clé de quota de test pour ne pas bloquer ton propre essai.

## Previous-retro follow-through

Aucun fichier de rétrospective précédent pour cet epic : rien à suivre (ce n'est pas « aucun point en suspens »).

## Action items

1. **Corriger F1** : traiter un compteur absent comme « laisse passer » (le site reste utilisable sans Redis) et ajouter un test avec un cache en panne. Propriétaire : Amelia (build). *Remédiation proposée, non appliquée.*
2. **Réconcilier F2 et F3 dans l'epic** (`Done when`) : soit les critères sont ramenés à ce qui est livré, soit des stories de suite les couvrent. Propriétaire : Sofia, sur décision de la personne. *Réconciliation proposée, non appliquée.*
3. **Nettoyer `deferred-work.md`** (F5) et y ajouter la restauration de la liste importée si elle reste voulue (F3). Propriétaire : Sofia.
4. **Test manuel dans le navigateur** du parcours complet sur 20 films, plus un essai avec deux processus et Redis (F7). Propriétaire : la personne.
5. **Process** : pour une story de risque moyen ou plus, demander une fois, avant le build, l'accord de lancer la revue indépendante, au lieu de la sauter en silence (F4). Propriétaire : la personne et John.

## Decision records

Proposée, non écrite (en attente de ton accord) : **adopter le tri par fusion déterministe à la place d'Elo**. Difficile à défaire (format de partie enregistrée changé), surprenante sans contexte (l'arrêt anticipé donne des fourchettes, l'export anticipé devient rare), vrai arbitrage. Raison dans le plan et l'epic (choix de la personne, comparaison avec l'autre implémentation). Plan : `story-classer-par-fusion-et-reprendre-sa-partie-plan.md`, commit `1fa27be`. Aucun ADR existant ne la couvre.

## Acceptance verdict

**Rejected** (critères déclarés). Raison : un constat bloquant reste ouvert (F1, imports en erreur 500 si Redis tombe) et deux critères de l'epic ne sont pas tenus à la lettre (F2, F3). Le reste est livré et vérifié : mention TMDB, quota (testé en réel), correspondance TMDB à statut (testée en réel), tri par fusion et reprise (tests, 58 passent).

Corriger F1 et réconcilier F2 et F3 ferait passer le verdict à **accepted-with-open-items**. Une décision humaine l'emporte sur ce verdict de la machine.

## Open questions

- F2 : veux-tu un vrai refus de `DJANGO_DEBUG=1` en production, ou la règle « éteint par défaut » suffit-elle ?
- F3 : la liste importée doit-elle survivre à un rafraîchissement, ou est-ce acceptable de la réimporter ?
- Veux-tu que l'ADR sur le tri par fusion soit écrit ?
