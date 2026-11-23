- source_plan: `_bmad-output/film-ranking/epic-film-ranking/tickets/story-importer-mes-films-plan.md`
  summary: Relancer la recherche TMDB sans l'année quand l'année Letterboxd ne correspond pas.
  evidence: TMDB et Letterboxd diffèrent parfois d'un an ; ces films reçoivent l'affiche par défaut alors que TMDB les connaît.
- source_plan: `_bmad-output/film-ranking/epic-film-ranking/tickets/story-importer-mes-films-plan.md`
  summary: Durcir DEBUG, SECRET_KEY et ALLOWED_HOSTS avant la mise en ligne.
  evidence: les valeurs par défaut de `backend/config/settings.py` sont celles du développement ; la mise en ligne est dans la story 3.
- source_plan: `_bmad-output/film-ranking/epic-film-ranking/tickets/story-jouer-les-duels-plan.md`
  summary: Reprendre le réglage du curseur après un rafraîchissement sur l'écran de budget, et la liste importée après « Retour à l'import ».
  evidence: la valeur du curseur n'est enregistrée qu'au clic sur « Commencer » ; `films`, `kind` et `year` ne sont pas restaurés depuis la session.
- source_plan: `_bmad-output/film-ranking/epic-film-ranking/tickets/story-jouer-les-duels-plan.md`
  summary: Valider budget et nombre de duels choisis à la lecture d'une session stockée.
  evidence: `isSession` n'impose ni `budget === budgetFor(n)` ni `chosen >= minBudget(budget)`.
