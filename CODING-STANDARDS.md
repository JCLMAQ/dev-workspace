# Conventions du monorepo

## Angular

Regrouper les vues par fonctionnalité et les SignalStores dans un dossier `store/`
au singulier. Suivre le [modèle Angular du dépôt](.agents/skills/angular-feature-signalstore/SKILL.md).
Les exemples de [workspace](libs/frontend/features/src/workspace/store) et
[des réglages IAM](libs/frontend/features/src/iam-settings/store) montrent comment
composer les ressources et mutations de `@ngrx-toolkit/core`. Exporter les features
sans option comme constantes `signalStoreFeature(...)`. Utiliser une fabrique si
la configuration varie. Créer les dépendances et l’état mutable par instance.

Les règles ESLint `workspace/feature-view`, `workspace/signalstore-structure` et
`workspace/toolkit-mutations` contrôlent les sources de `frontend-features`.
Vérifier en revue la portée d’injection, le choix de l’opérateur de concurrence et
l’invalidation des données au changement de session.

Le composant gère les événements DOM, le focus, les sorties et les brouillons de formulaire.
Le Signal Store orchestre les requêtes et expose l’état de la vue. Les services de
frontend-data-access portent REST et GraphQL. Injecter les services de présentation
comme I18n directement dans la vue est acceptable.

Fournir le store au composant qui possède le flux. Remonter au parent commun si des vues
partagent cet état. Réserver la portée racine aux données réellement globales.
Garder les mots de passe et codes de confirmation hors de l’état persistant.
Limiter les secrets temporaires au flux concerné et les effacer à sa fermeture.
En cas de changement de session, empêcher une ancienne réponse de modifier le nouvel état.

Dériver les valeurs avec computed. Pour un brouillon Signal Forms réinitialisé par
un changement de source, préférer linkedSignal. Isoler les validations réutilisables.
Vérifier la politique de cache Apollo avant de dupliquer une collection dans un store.

Les avertissements de taille servent à repérer une responsabilité à extraire.
Dans le dashboard, séparer les calculs purs de placement, les interactions clavier ou
pointeur et la persistance. Conserver un seul propriétaire pour le cycle de vie de la
session de déplacement, ses écouteurs et son annulation.

## API et frontières

Respecter les tags Nx. Placer les règles métier partagées entre REST et GraphQL dans
les services du domaine. Conserver les contrôles d’accès sur chaque point d’entrée.
Modifier les sources Prisma et GraphQL puis régénérer les contrats via les cibles Nx.
Éviter toute édition manuelle des répertoires generated.

## Validation

Tester les comportements publics, y compris les erreurs, les résultats vides et les
soumissions concurrentes. Simuler les frontières réseau. Vérifier la navigation au clavier,
le focus visible, les libellés accessibles et les contrastes en navigateur.
Les tests axe-core sous jsdom ne mesurent pas les contrastes.
