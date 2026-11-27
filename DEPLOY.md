# Mise en ligne (Docker)

Un conteneur `web` sert l'API Django et le frontend sur le port 8000 ; Redis tourne à côté (facultatif pour le fonctionnement).

1. Sur le serveur, récupérer le dépôt et installer Docker avec le plugin Compose.
2. Créer le fichier de secrets :
   ```
   cp .env.production.example .env.production
   ```
   Renseigner `DJANGO_SECRET_KEY` (par exemple `python3 -c "import secrets; print(secrets.token_urlsafe(50))"`), `DJANGO_ALLOWED_HOSTS` (ton domaine) et `TMDB_TOKEN`.
3. Construire et lancer :
   ```
   docker compose -f docker-compose.prod.yml up -d --build
   ```
4. Vérifier : `curl -I -H "Host: <ton-domaine>" http://localhost:8000/` répond 200 (l'hôte doit être celui de `DJANGO_ALLOWED_HOSTS`) et les logs (`docker compose -f docker-compose.prod.yml logs web`) ne montrent pas d'erreur.
5. Placer un proxy HTTPS (Caddy, nginx...) devant le port 8000 pour ton domaine.

Sans `DJANGO_SECRET_KEY` ou `DJANGO_ALLOWED_HOSTS`, le serveur refuse de démarrer et le dit dans les logs. Ne jamais committer `.env.production`.

Mise à jour : `git pull` puis relancer la commande de l'étape 3.

Les imports sont limités par adresse (`RATE_IMPORT`, `RATE_IMPORT_WINDOW`). Derrière ton proxy HTTPS, garde `TRUST_PROXY=1` et vérifie que le proxy ajoute bien `X-Forwarded-For` ; sans cela tout le monde partage la même adresse. Le compteur passe par le cache Redis, donc il vaut pour les deux processus.
