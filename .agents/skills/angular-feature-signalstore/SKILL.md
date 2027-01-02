---
name: angular-feature-signalstore
description: >-
  Appliquer le modèle todo de fullstack-dev pour créer, modifier ou revoir une
  fonctionnalité Angular de dev-workspace, son arborescence, ses vues routées,
  son NgRx SignalStore et ses ressources ou mutations @ngrx-toolkit/core.
  Exclure les composants de présentation autonomes et le backend.
---

# Fonctionnalités Angular du monorepo

Appliquer ces conventions locales en complément de CODING-STANDARDS.md.
Le modèle provient de `fullstack-dev/libs/frontend/features/todo/src/lib`.
Les règles ci-dessous suffisent sans accès au dépôt voisin. Vérifier les signatures
dans les versions installées. Consulter [SignalStore](../ngrx-signal-store/SKILL.md)
et [Toolkit](../ngrx-toolkit/SKILL.md) pour les API.

## Organiser par fonctionnalité

Prendre `todo` comme exemple de nom en kebab-case. Dans ce dépôt, utiliser
l’arborescence suivante pour une fonctionnalité routée avec liste et détail.

```text
libs/frontend/features/src/todo/
  lib.routes.ts
  services/
    todo-service.ts
    todo-service.spec.ts
  store/
    todo-slice.ts
    todo-store.ts
    todo-store.spec.ts
    todo-store-methods.ts
    todo-store-mutations.ts
    todo-helpers.ts
    todo-updaters.ts
  todo/
    todo.ts
    todo.html
    todo.scss
    todo.spec.ts
  todo-list/
  todo-sub-list/
  todo-detail/
    todo-detail.ts
    todo-detail.html
    todo-detail.scss
    todo-detail.spec.ts
    todo-detail.schema.ts
    todo-editor.ts
    todo-relations.ts
```

- Donner à chaque vue son propre dossier et le même radical pour le composant,
  le template, les styles et les tests. Garder schéma, éditeur et relations près du détail.
- Créer uniquement les vues et fichiers ayant une responsabilité réelle. Réserver
  `services/` aux adaptateurs du flux. Garder les appels REST et GraphQL dans
  `libs/frontend/data-access/src/{rest,graphql}/`. Réutiliser les contrats du dépôt.
- Regrouper le store dans `store/` au singulier. Lors d’une intervention sur
  l’existant, appliquer le découpage au périmètre demandé et préserver les imports publics.

## Composer le SignalStore

Utiliser `signalStore` de `@ngrx/signals` pour l’état et l’orchestration du flux.
Fournir le store au composant propriétaire. Pour une liste et un détail routés,
déclarer `providers: [TodoStore]` sur leur route parente dans `lib.routes.ts`.
Injecter la même instance dans les enfants. Réserver la racine à l’état global.

1. Définir `TodoState` et `initialTodoState` dans `todo-slice.ts` pour les données
   modifiables du flux (critères, mode, onglet). Garder les brouillons, le focus
   et les événements DOM dans les vues.
2. Assembler les features dans `todo-store.ts` dans l’ordre de leurs dépendances.
   Commencer par `withState` puis injecter les dépendances privées avec
   `withProps` (par exemple `_todoService`). Utiliser `withDevtools('TodoStore')`
   en développement pour les stores sans données sensibles.
3. Déclarer les ressources avant les méthodes qui les consomment. Extraire
   `withTodoMethods` dans `todo-store-methods.ts` avec `signalStoreFeature`
   et `withMethods` pour le rechargement et les commandes locales. Typer les
   prérequis de chaque feature avec `type`. Exporter les features sans option
   comme constantes et réserver les fabriques aux features configurables.
   Créer les dépendances et l’état mutable par instance. Modifier l’état via
   `patchState` dans le store.
4. Installer la sélection et la navigation avant les mutations qui en dépendent.
   Isoler les calculs purs dans `todo-helpers.ts` et les mises à jour réutilisables
   dans `todo-updaters.ts`. Réserver `withUndoRedo` aux collections dont les
   modifications locales sont annulables.
5. Exposer les dérivations via `withComputed` et `computed`. Pour une liste locale,
   appliquer filtre, tri puis pagination. Réserver `withHooks` au cycle de vie.
   Vérifier les imports des extensions partagées du modèle avant de les réutiliser.

## Lire et écrire avec @ngrx-toolkit/core

- Pour une collection d’entités, utiliser `withEntityResources` avec une clé
  plurielle stable, par exemple `todos`. Consommer `todosEntities()`,
  `todosEntityMap()`, `todosIsLoading()` et `todosError()`. Ne pas ajouter
  `withEntities` pour la même collection ni recopier ses indicateurs dans le slice.
  Utiliser `withResource` pour une ressource simple. Si Apollo possède la collection,
  vérifier sa politique de cache et conserver une seule source de vérité.
- Regrouper les écritures dans `withTodoMutations` de `todo-store-mutations.ts`
  avec `signalStoreFeature` et `withMutations`. Utiliser les fabriques du service
  avec `httpMutation` pour HTTP ou `rxMutation` pour un Observable. Choisir la
  concurrence selon le besoin, par exemple `concatOp` pour conserver l’ordre
  ou `exhaustOp` pour ignorer une deuxième soumission en cours.
- Dans `onSuccess`, réconcilier la réponse et la sélection dans un même
  `patchState` avec `addEntity`, `updateEntity` ou `removeEntity` de
  `@ngrx/signals/entities` et la même clé de collection. Ces opérations modifient
  la vue locale. Recharger la ressource si le serveur doit recalculer la liste.
  Pour Apollo, mettre à jour ou invalider le cache propriétaire.
- Dans `onError`, préserver les données valides et exposer l’erreur à la vue.
  Consommer les signaux de mutation, par exemple `saveTodoIsPending()`.
  Empêcher une réponse tardive de modifier une nouvelle session.

## Vérifier

Consulter les exemples du dépôt dans `libs/frontend/features/src/workspace/store/`
et `libs/frontend/features/src/iam-settings/store/`. Le lint applique les règles
`workspace/feature-view`, `workspace/signalstore-structure` et
`workspace/toolkit-mutations` dans `frontend-features`. Vérifier aussi la portée
des stores et les garanties de concurrence et de session.

En revue, signaler les écarts avec le fichier concerné et la correction attendue.
Tester via l’API publique du store avec la frontière réseau simulée. Couvrir selon
le flux le partage liste/détail, le résultat vide, les erreurs, les soumissions
concurrentes et la cohérence de la sélection après suppression. Appliquer les
vérifications Nx prescrites dans AGENTS.md.
