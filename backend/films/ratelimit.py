"""Limitation des imports par adresse, en fenêtre fixe, comptée dans le cache Django.

Le cache est partagé entre processus quand REDIS_URL est posé (production) ; en local il est propre
à chaque processus. Les clés expirent avec la fenêtre : aucune adresse n'est conservée au-delà."""
import time

from django.conf import settings
from django.core.cache import cache


def client_ip(request):
    if settings.TRUST_PROXY:
        # Derrière un proxy : l'adresse du visiteur est la dernière ajoutée à X-Forwarded-For.
        forwarded = request.META.get("HTTP_X_FORWARDED_FOR", "")
        if forwarded:
            return forwarded.split(",")[-1].strip()
    return request.META.get("REMOTE_ADDR", "inconnue")


def retry_after(request, group="import"):
    """Compte cette requête. Retourne None si elle passe, sinon les secondes à attendre."""
    limit, window = settings.RATE_IMPORT, settings.RATE_IMPORT_WINDOW
    if limit <= 0:
        return None
    now = time.time()
    key = f"rl:{group}:{client_ip(request)}:{int(now // window)}"
    cache.add(key, 0, window)
    try:
        count = cache.incr(key)
    except ValueError:  # la clé a expiré entre add et incr
        cache.set(key, 1, window)
        count = 1
    if count is None or count <= limit:
        # count est None quand le cache est en panne (Redis coupé, erreurs ignorées) : on laisse
        # passer, le site reste utilisable sans limitation plutôt que de répondre 500.
        return None
    return max(1, int(window - now % window))
