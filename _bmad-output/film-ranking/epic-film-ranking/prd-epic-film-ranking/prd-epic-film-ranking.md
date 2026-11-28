---
title: "Classement de films par duels"
template: prd-epic
label: "Epic PRD"
version: 1.1.0
description: "One capability's requirements, with or without a parent PRD: journeys, FRs, rules, measures."
agents: [bmad-agent-pm]
status: final
created: "2026-12-02"
updated: "2026-12-02"
sources: []
---

# Classement de films par duels

## Table of Contents

- [Context](#context)
- [Journeys and flows](#journeys-and-flows)
- [Requirements](#requirements)
- [Rules, edge cases and failure modes](#rules-edge-cases-and-failure-modes)
- [Instrumentation](#instrumentation)
- [Seams](#seams)
- [Product specifics](#product-specifics)
- [Chunky story slice map](#chunky-story-slice-map)
- [Open questions](#open-questions)

## Context

**Problème.** Letterboxd permet déjà de faire des listes et des classements. Ce qui est pénible, c'est de départager des dizaines de films à la main. Cet epic ajoute un outil de **classement par duels** : l'utilisateur choisit entre deux films à la fois, le site en déduit un classement par tri par fusion, et l'utilisateur l'exporte en visuel de story.

**Pour qui.** Les cinéphiles qui ont un compte Letterboxd, qui veulent un classement propre de leurs films vus et le partager sur les réseaux. C'est un projet « pour le fun ».

**Hors de cet epic (plus tard).** Statistiques sur le classement, musique, comptes utilisateurs, stockage serveur des classements.

**Mesure.** Le projet est un loisir, donc un seul signal léger : [ASSUMPTION: un classement de 20 films va de l'import à l'export en moins de 5 minutes].

**Invariants.**
- Aucun compte : tout l'état du classement vit dans le navigateur ou dans le lien partagé. Pas de stockage serveur en V1.
- Le nombre de duels est annoncé avant de commencer (pire cas du tri par fusion), sans plafond ; la personne peut s'arrêter à tout moment.
- Le classement vient d'un tri par fusion déterministe : l'état d'une partie se résume à l'ordre de départ (graine) et au journal des réponses ; annuler ou reprendre revient à rejouer ce journal.

**Décision du 2026-12-02.** Le tri par fusion remplace Elo (comparaison avec l'autre implémentation « Face-à-face »). Un arrêt anticipé ne donne plus un classement complet approximatif mais des fourchettes de rang ; l'export en images n'est proposé que si le top 10 et le flop 10 sont déterminés.

**Noms et systèmes touchés.** Export CSV Letterboxd, page publique de profil Letterboxd (scraping), source des affiches et métadonnées de films [ASSUMPTION: TMDB].

## Journeys and flows

**UJ-1 — Je classe mes films de l'année et je les partage.**
Léa a vu 40 films en 2025 et veut un top 10 / flop 10 pour sa story.
1. Elle importe son export CSV Letterboxd (ou colle le lien de son profil public), puis choisit l'année de sortie à classer. Le site liste les films retenus. (FR-01, FR-02, FR-03)
2. Le site annonce « jusqu'à N duels » avant de commencer ; elle peut choisir de s'arrêter après moins de duels avec une barre. (FR-05, FR-05b)
3. Elle enchaîne les duels : deux affiches, un clic ou les flèches ← → pour choisir. Une barre de progression et un classement provisoire en fourchettes montrent l'avancement. Si elle rafraîchit la page, sa partie reprend où elle était. (FR-06, FR-12, FR-13)
4. À la fin, elle voit son classement complet et peut le corriger en déplaçant un film par glisser-déposer. Si elle arrête avant, elle voit des fourchettes de rang et peut reprendre les duels. (FR-07, FR-08, FR-07b)
5. Elle exporte une image au format story avec le top 10 et le flop 10, et copie un lien partageable. (FR-09, FR-10)

**UJ-2 — J'importe une liste Letterboxd.** Même parcours, mais l'entrée est une liste Letterboxd : aucun filtre d'année n'est proposé. (FR-04)

**Flux alternatifs.**
- Lien de profil indisponible ou page illisible : le site propose l'import CSV à la place. (FR-03)
- L'utilisateur arrête en cours de route : il voit des fourchettes de rang et peut reprendre ; l'export attend que top et flop soient déterminés. (FR-08, FR-09)

## Requirements

**Import**
- **FR-01 — Import CSV:** l'utilisateur peut importer un export CSV Letterboxd (films vus) et obtenir la liste des films reconnus.
- **FR-02 — Filtre par année de sortie:** l'utilisateur peut restreindre l'import à une année de sortie. Un film dont la sortie est cataloguée sur l'année d'avant n'est pas retenu : c'est accepté.
- **FR-03 — Import par lien de profil:** l'utilisateur peut coller le lien de son profil Letterboxd public et obtenir sa liste de films vus, par lecture de la page publique. Si la lecture échoue, le site le dit et propose l'import CSV.
- **FR-04 — Import d'une liste Letterboxd:** l'utilisateur peut importer une liste Letterboxd (CSV ou lien) ; le filtre d'année n'est pas proposé.

**Duels**
- **FR-05 — Budget de duels annoncé:** avant le premier duel, le site affiche le nombre maximal de duels du tri par fusion pour la taille de la liste. Il n'y a pas de plafond (décision du 2026-12-02).
- **FR-05b — Arrêter après N duels:** avant de commencer, l'utilisateur peut choisir de s'arrêter après N duels, de 5 au minimum jusqu'au maximum annoncé, avec une barre (curseur) ; le nombre est mis à jour. Moins de duels donne des fourchettes de rang et des films jamais comparés plutôt qu'un classement complet, et le site le dit.
- **FR-06 — Duel:** l'utilisateur peut choisir le film gagnant entre deux affiches, au clic, au toucher ou avec les flèches ← →, voir sa progression, et annuler son dernier choix. Une paire déjà tranchée n'est jamais reposée.
- **FR-07 — Classement final:** l'utilisateur peut voir son classement complet quand tous les duels sont joués.
- **FR-07b — Correction manuelle:** quand le classement est complet, l'utilisateur peut déplacer un film dans le classement par glisser-déposer (souris ou tactile), et annuler son dernier déplacement. L'export et le lien reflètent le classement corrigé.
- **FR-08 — Arrêt anticipé:** l'utilisateur peut arrêter à tout moment et voir ce que les duels déjà joués établissent : un rang ou une fourchette de rangs (« 3–5 ») par film comparé, et la liste des films jamais comparés. Il peut reprendre les duels à tout moment.

**Export et partage**
- **FR-09 — Images story:** l'utilisateur peut télécharger deux images au format story (9:16), une pour son top 10 et une pour son flop 10. L'export n'est proposé que si le top 10 et le flop 10 sont déterminés ; sinon le site propose de continuer les duels pour les départager.
- **FR-10 — Lien partageable:** l'utilisateur peut obtenir un lien qui rouvre son classement. Le classement est encodé dans le lien lui-même, sans stockage serveur.
- **FR-11 — Sans compte:** tout le parcours fonctionne sans inscription.

**Reprise et suivi**
- **FR-12 — Reprise de partie:** après un rafraîchissement du navigateur, la partie reprend : liste importée, réglage du curseur et duels joués sont conservés, par liste.
- **FR-13 — Classement provisoire en direct:** pendant les duels, l'utilisateur peut voir le classement provisoire en fourchettes de rang, et les films pas encore comparés.

## Rules, edge cases and failure modes

| Cas | Ce que fait le produit |
|---|---|
| CSV invalide ou mal formé | Message clair, aucun film importé, l'utilisateur peut recommencer |
| Film du CSV sans affiche ou sans correspondance | Le film reste dans la liste avec une affiche par défaut |
| Liste trop courte (moins de 2 films) | Pas de duels ; message qui demande plus de films |
| Liste très longue | Au plus 200 films ; message clair au-delà |
| Page de profil illisible (blocage, changement de structure) | Message d'échec, repli vers l'import CSV (FR-03) |
| Profil privé ou inexistant | Message qui l'explique |
| Même film présent deux fois | Un seul exemplaire gardé |
| Rafraîchissement du navigateur en plein duel | La partie reprend : liste, curseur et duels (FR-12) |
| Lien partageable trop long ou invalide | Message d'erreur, et l'image reste disponible |
| Glisser-déposer sur mobile, ou liste longue | Défilement automatique pendant le déplacement ; le film reste au rang où il est déposé |
| Curseur réglé au minimum | Avertissement : surtout des fourchettes de rang, peu de films départagés |
| Arrêt anticipé, top 10 ou flop 10 non déterminé | Fourchettes de rang affichées ; export désactivé avec un message et une proposition de reprendre les duels (FR-08, FR-09) |
| Journal de réponses ou partie enregistrée incohérent | La partie enregistrée est ignorée avec un message ; l'import reste utilisable |

## Instrumentation

| Mesure | Comment | Qui lit |
|---|---|---|
| Part des classements démarrés qui vont jusqu'à l'export | Événements « import », « premier duel », « export » [ASSUMPTION: analytique minimale ou aucune en V1] | Toi |
| Durée import → export pour 20 films | Horodatage côté navigateur | Toi |
| Taux d'échec de l'import par lien de profil | Événement d'échec | Toi |

## Seams

| L'autre côté | Ce que l'epic en attend | Propriétaire | Si indisponible |
|---|---|---|---|
| Page publique Letterboxd | Liste des films vus | Letterboxd (aucun engagement) | Repli vers le CSV (FR-03) |
| Source des affiches [ASSUMPTION: TMDB] | Affiches et métadonnées | Tiers | Affiche par défaut |

## Product specifics

### Produit grand public
- **Ton :** léger, ludique. [ASSUMPTION]
- **Plateforme :** web, d'abord mobile, parce que le partage se fait en story. [ASSUMPTION]
- **Monétisation :** aucune.

## Chunky story slice map

| Story | Résultat | Parcours |
|---|---|---|
| S1 — Importer mes films | L'utilisateur arrive avec une liste de films prête à classer (CSV, lien, liste, filtre d'année) | UJ-1 étape 1, UJ-2 |
| S2 — Jouer les duels | L'utilisateur voit le budget, enchaîne les duels et obtient son classement, qu'il peut corriger à la main (livré avec Elo ; le tri par fusion le remplace en S4) | UJ-1 étapes 2 à 4 |
| S3 — Exporter et partager | L'utilisateur obtient les images story et le lien | UJ-1 étape 5 |
| S4 — Classer par fusion et reprendre sa partie (epic `epic-fiabiliser-le-classement`) | Le tri par fusion remplace Elo ; la partie survit à un rafraîchissement ; fourchettes de rang et flèches ← → | UJ-1 étapes 2 à 4 |

**Couverture des exigences (100 %)**

| Exigence | Story |
|---|---|
| FR-01, FR-02, FR-03, FR-04 | S1 |
| FR-05, FR-05b, FR-06, FR-07, FR-07b, FR-08 | S2, révisées par S4 |
| FR-12, FR-13 | S4 |
| FR-09 | S3, condition d'export révisée par S4 |
| FR-10 | S3 (reporté) |
| FR-11 | S1, S2, S3 |
| Instrumentation (3 mesures) | S1 (échec import), S2 (premier duel), S3 (export) |

## Open questions

- **OQ-1** — [Résolue 2026-12-02] Liste limitée à 200 films, curseur à 5 duels au minimum, sans plafond.
- **OQ-2** — Le lien encode le classement : une très longue liste peut dépasser la longueur d'URL raisonnable. Limiter le lien au top 10 / flop 10 ? Bloque FR-10.
- **OQ-3** — Le scraping du profil public est fragile et peut enfreindre les conditions de Letterboxd. Il fonctionne aujourd'hui ; faut-il l'assumer en V1 ? Bloque FR-03.
- **OQ-4** — Format exact de l'export : une seule image avec top 10 et flop 10, ou deux images ? Bloque FR-09.
- **OQ-5** — Source des affiches (TMDB ?) et ses conditions d'usage.
