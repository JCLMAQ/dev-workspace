# API GraphQL

La bibliothèque `@workspace/backend-graphql` expose un endpoint Apollo à l’adresse `/graphql`. NestJS génère le schéma à partir des classes et décorateurs TypeScript (approche *code-first*). Voir la [documentation des résolveurs NestJS](https://docs.nestjs.com/graphql/resolvers).

## Utilisation

Importer `ApiGraphqlModule` depuis `@workspace/backend-graphql` dans le module racine de l’application NestJS. `nest-app` l’importe déjà et écoute par défaut sur `http://127.0.0.1:3300`.

- Le catalogue expose les requêtes publiques `categories`, `languages`, `organizations`, `posts`, `stories`, `tags` et `words`.
- La requête `projects` et la mutation `createProject(name: String!)` utilisent le membre authentifié. Fournir l’en-tête HTTP `Authorization: Bearer <jeton>`.
- Le champ `Project.owner` utilise un DataLoader créé pour chaque requête GraphQL. Il regroupe les recherches de membres et réutilise les résultats au sein de cette requête.

## Administration des utilisateurs

Les requêtes `users(offset: Int = 0)` et `user(id: String!)` et les mutations `createUser(input: CreateUserInput!)`, `updateUser(id: String!, input: UpdateUserInput!)` et `deleteUser(id: String!)` utilisent le même service que l’API REST. Elles nécessitent un jeton Bearer dont l’identifiant de membre figure dans `USER_ADMIN_MEMBER_IDS`.

`users` renvoie jusqu’à 100 utilisateurs par appel. `createUser` prend un nom et une adresse e-mail. Pour `updateUser`, fournir au moins l’un de ces champs. `deleteUser` effectue une suppression logique et renvoie `true` en cas de succès.

## Structure

| Emplacement | Rôle |
| --- | --- |
| [api-graphql.module.ts](src/api-graphql.module.ts) | Assemble les modules fonctionnels et configure Apollo et le contexte GraphQL |
| [catalog/](src/catalog/) | Déclare les requêtes publiques du catalogue et importe le module de base de données |
| [projects/](src/projects/) | Regroupe le résolveur protégé par JWT, les modèles `Project` et `Member`, et le DataLoader |
| [models/domain-models.ts](src/models/domain-models.ts) | Déclare les autres types du schéma, dont les types inclus via `orphanedTypes` |
| [graphql-schema.ts](src/graphql-schema.ts) | Expose la liste des résolveurs et les options utilisées pour exporter le schéma |
| [index.ts](src/index.ts) | Expose l’API publique de la bibliothèque |

## Générer le schéma

Depuis la racine du monorepo, exécuter `pnpm exec nx run nest-app:schema`. Le fichier SDL est écrit dans `dist/schema/schema.graphql`. Lors de l’ajout d’un résolveur, le déclarer dans les fournisseurs de son module et l’ajouter à `graphqlResolvers` pour qu’il soit aussi pris en compte lors de l’export hors ligne.
