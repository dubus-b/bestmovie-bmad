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

**Problème.** Letterboxd permet déjà de faire des listes et des classements. Ce qui est pénible, c'est de départager des dizaines de films à la main. Cet epic ajoute un outil de **classement par duels** : l'utilisateur choisit entre deux films à la fois, le site en déduit un classement complet, et l'utilisateur l'exporte en visuel de story.

**Pour qui.** Les cinéphiles qui ont un compte Letterboxd, qui veulent un classement propre de leurs films vus et le partager sur les réseaux. C'est un projet « pour le fun ».

**Hors de cet epic (plus tard).** Statistiques sur le classement, musique, comptes utilisateurs, stockage serveur des classements.

**Mesure.** Le projet est un loisir, donc un seul signal léger : [ASSUMPTION: un classement de 20 films va de l'import à l'export en moins de 5 minutes].

**Invariants.**
- Aucun compte : tout l'état du classement vit dans le navigateur ou dans le lien partagé. Pas de stockage serveur en V1.
- Le nombre de duels est plafonné et annoncé avant de commencer.

**Noms et systèmes touchés.** Export CSV Letterboxd, page publique de profil Letterboxd (scraping), source des affiches et métadonnées de films [ASSUMPTION: TMDB].

## Journeys and flows

**UJ-1 — Je classe mes films de l'année et je les partage.**
Léa a vu 40 films en 2025 et veut un top 10 / flop 10 pour sa story.
1. Elle importe son export CSV Letterboxd (ou colle le lien de son profil public), puis choisit l'année de sortie à classer. Le site liste les films retenus. (FR-01, FR-02, FR-03)
2. Le site annonce « environ N duels » avant de commencer ; elle peut réduire ce nombre avec une barre. (FR-05, FR-05b)
3. Elle enchaîne les duels : deux affiches, un clic pour choisir. Une barre de progression montre l'avancement. (FR-06)
4. À la fin (ou quand elle arrête), elle voit son classement complet et peut le corriger en déplaçant un film par glisser-déposer. (FR-07, FR-08, FR-07b)
5. Elle exporte une image au format story avec le top 10 et le flop 10, et copie un lien partageable. (FR-09, FR-10)

**UJ-2 — J'importe une liste Letterboxd.** Même parcours, mais l'entrée est une liste Letterboxd : aucun filtre d'année n'est proposé. (FR-04)

**Flux alternatifs.**
- Lien de profil indisponible ou page illisible : le site propose l'import CSV à la place. (FR-03)
- L'utilisateur arrête en cours de route : il obtient un classement partiel. (FR-08)

## Requirements

**Import**
- **FR-01 — Import CSV:** l'utilisateur peut importer un export CSV Letterboxd (films vus) et obtenir la liste des films reconnus.
- **FR-02 — Filtre par année de sortie:** l'utilisateur peut restreindre l'import à une année de sortie. Un film dont la sortie est cataloguée sur l'année d'avant n'est pas retenu : c'est accepté.
- **FR-03 — Import par lien de profil:** l'utilisateur peut coller le lien de son profil Letterboxd public et obtenir sa liste de films vus, par lecture de la page publique. Si la lecture échoue, le site le dit et propose l'import CSV.
- **FR-04 — Import d'une liste Letterboxd:** l'utilisateur peut importer une liste Letterboxd (CSV ou lien) ; le filtre d'année n'est pas proposé.

**Duels**
- **FR-05 — Budget de duels annoncé:** avant le premier duel, le site affiche le nombre de duels prévu, calculé selon la taille de la liste, avec un plafond qui évite des centaines de duels. L'algorithme est laissé à la conception technique ; le PRD fixe seulement l'annonce et le plafond.
- **FR-05b — Curseur de réduction:** avant de commencer, l'utilisateur peut réduire ce nombre de duels avec une barre (curseur) et voit le nombre mis à jour ; moins de duels donne un classement moins précis, et le site le dit. [ASSUMPTION: le curseur ne peut que réduire, pas dépasser le nombre prévu ; borne minimale à définir, voir OQ-1]
- **FR-06 — Duel:** l'utilisateur peut choisir le film gagnant entre deux affiches, voir sa progression, et annuler son dernier choix.
- **FR-07 — Classement final:** l'utilisateur peut voir son classement complet à la fin des duels.
- **FR-07b — Correction manuelle:** à la fin des duels, l'utilisateur peut déplacer un film dans le classement par glisser-déposer (souris ou tactile), et annuler son dernier déplacement. L'export et le lien reflètent le classement corrigé.
- **FR-08 — Arrêt anticipé:** l'utilisateur peut arrêter à tout moment et voir le classement obtenu avec les duels déjà joués. [ASSUMPTION: oui]

**Export et partage**
- **FR-09 — Image story:** l'utilisateur peut télécharger une image au format story (9:16) avec son top 10 et son flop 10.
- **FR-10 — Lien partageable:** l'utilisateur peut obtenir un lien qui rouvre son classement. Le classement est encodé dans le lien lui-même, sans stockage serveur.
- **FR-11 — Sans compte:** tout le parcours fonctionne sans inscription.

## Rules, edge cases and failure modes

| Cas | Ce que fait le produit |
|---|---|
| CSV invalide ou mal formé | Message clair, aucun film importé, l'utilisateur peut recommencer |
| Film du CSV sans affiche ou sans correspondance | Le film reste dans la liste avec une affiche par défaut |
| Liste trop courte (moins de 2 films) | Pas de duels ; message qui demande plus de films |
| Liste très longue | [ASSUMPTION: taille maximale à définir] ; le plafond de duels s'applique |
| Page de profil illisible (blocage, changement de structure) | Message d'échec, repli vers l'import CSV (FR-03) |
| Profil privé ou inexistant | Message qui l'explique |
| Même film présent deux fois | Un seul exemplaire gardé |
| Rafraîchissement du navigateur en plein duel | [ASSUMPTION: la progression est conservée localement] |
| Lien partageable trop long ou invalide | Message d'erreur, et l'image reste disponible |
| Glisser-déposer sur mobile, ou liste longue | Défilement automatique pendant le déplacement ; le film reste au rang où il est déposé |
| Curseur réglé au minimum | Avertissement : classement approximatif |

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
| S2 — Jouer les duels | L'utilisateur voit le budget, enchaîne les duels et obtient son classement, complet ou partiel, qu'il peut corriger à la main | UJ-1 étapes 2 à 4 |
| S3 — Exporter et partager | L'utilisateur obtient l'image story et le lien | UJ-1 étape 5 |

**Couverture des exigences (100 %)**

| Exigence | Story |
|---|---|
| FR-01, FR-02, FR-03, FR-04 | S1 |
| FR-05, FR-05b, FR-06, FR-07, FR-07b, FR-08 | S2 |
| FR-09, FR-10 | S3 |
| FR-11 | S1, S2, S3 |
| Instrumentation (3 mesures) | S1 (échec import), S2 (premier duel), S3 (export) |

## Open questions

- **OQ-1** — Taille maximale d'une liste, et nombre minimal de duels du curseur. Bloque FR-05 et FR-05b. À trancher avant la conception technique.
- **OQ-2** — Le lien encode le classement : une très longue liste peut dépasser la longueur d'URL raisonnable. Limiter le lien au top 10 / flop 10 ? Bloque FR-10.
- **OQ-3** — Le scraping du profil public est fragile et peut enfreindre les conditions de Letterboxd. Il fonctionne aujourd'hui ; faut-il l'assumer en V1 ? Bloque FR-03.
- **OQ-4** — Format exact de l'export : une seule image avec top 10 et flop 10, ou deux images ? Bloque FR-09.
- **OQ-5** — Source des affiches (TMDB ?) et ses conditions d'usage.
