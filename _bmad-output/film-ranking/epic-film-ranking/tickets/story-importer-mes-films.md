---
id: 1
type: story
title: "Importer mes films"
parent: epic-film-ranking
covers: [R1, R2, R3, R9, R10]
after: []
refined: true
hitl: true
risk: medium
---

# Importer mes films

## Description

L'utilisateur arrive avec une liste de films prête à classer, depuis un CSV Letterboxd, un lien de profil public ou une liste Letterboxd, avec un filtre d'année. Une personne crée d'abord le token de l'API TMDB (gratuite) pour les affiches.

## Requirements

1. **Import CSV** (R1 / FR-01)
   **Given** un export CSV Letterboxd valide
   **When** l'utilisateur l'importe
   **Then** la liste des films reconnus s'affiche, chacun avec son affiche
   **And** un film sans correspondance ou sans affiche reste dans la liste avec une affiche par défaut
   **And** un film présent deux fois n'apparaît qu'une fois

2. **CSV invalide** (R1 / FR-01)
   **Given** un fichier mal formé
   **When** l'utilisateur l'importe
   **Then** un message clair s'affiche, aucun film n'est importé et il peut recommencer

3. **Filtre d'année** (R1 / FR-02)
   **Given** une liste importée depuis un CSV ou un profil
   **When** l'utilisateur choisit une année de sortie
   **Then** seuls les films de cette année restent ; un film catalogué sur l'année précédente n'est pas retenu

4. **Import par lien de profil** (R2 / FR-03)
   **Given** le lien d'un profil Letterboxd public
   **When** l'utilisateur le colle
   **Then** sa liste de films vus s'affiche, avec le filtre d'année

5. **Profil illisible, privé ou inexistant** (R2 / FR-03)
   **Given** un lien dont la page est illisible, privée ou inexistante
   **When** l'utilisateur le colle
   **Then** le site dit pourquoi, sans rien importer, et propose l'import CSV

6. **Import d'une liste** (R3 / FR-04)
   **Given** une liste Letterboxd, en CSV ou par lien
   **When** l'utilisateur l'importe
   **Then** ses films s'affichent et aucun filtre d'année n'est proposé

7. **Taille de la liste** (R1 / C3)
   **Given** une liste importée
   **When** elle compte plus de 200 films
   **Then** le site refuse le dépassement avec un message ; **And** une liste de moins de 2 films affiche un message qui demande plus de films

8. **Sans compte** (R9 / FR-11)
   **Given** un nouveau visiteur
   **When** il importe une liste
   **Then** aucune inscription n'est demandée

9. **Mesure d'échec** (R10)
   **Given** un import par lien de profil
   **When** la lecture échoue
   **Then** un événement d'échec est enregistré dans le navigateur de façon relevable ; un import réussi n'en produit pas

## Boundaries

- Hors de cette story : duels, classement, export.
- Must not change: rien n'est écrit sur Letterboxd.

## References

- parent — _bmad-output/film-ranking/epic-film-ranking/epic-film-ranking.md (Requirements, Constraints, Done when)
- prd — _bmad-output/film-ranking/epic-film-ranking/prd-epic-film-ranking/prd-epic-film-ranking.md (Rules, edge cases and failure modes)
- architecture — API TMDB (token à fournir par la personne avant de coder l'affiche)

## Notes

- Assumption: l'analytique de R10 reste minimale (événement local ou simple compteur), à confirmer avant de construire.
- Risk medium: la lecture de la page publique est fragile ; vérifier au-delà des critères que le repli CSV reste utilisable quand la lecture échoue.
