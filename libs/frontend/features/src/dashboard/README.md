# Tableau de bord

La vue authentifiée « Tableau de bord » est chargée à la demande dans Workspace.
Le catalogue reprend les données de démonstration de fullstack-dev. Les liens vidéo ouvrent YouTube.

- Utiliser « Widgets » pour ajouter une carte par clic ou glisser-déposer.
- Déplacer une carte par son titre. Au clavier, utiliser Espace ou Entrée, les flèches, puis Espace ou Entrée pour valider ou Échap pour annuler.
- Survoler la carte ou lui donner le focus pour afficher les poignées de taille et le bouton de suppression.
- La grille de douze colonnes passe à une pile ordonnée sous 768 px de largeur disponible.

Le navigateur conserve la disposition dans `dashboardLayout` et migre les anciennes clés
`dashboardWidgets` et `dashboardWidgetsOrder`. La déconnexion explicite efface ces clés.
La disposition ne contient que des identifiants, tailles, positions et ordres.

Le catalogue se trouve dans `catalog/widgets.registry.ts`. Chaque composant de widget reçoit son identifiant via l’entrée `id`.
Les tests de la grille, des interactions et du stockage sont inclus dans `pnpm nx test angular-app`.
