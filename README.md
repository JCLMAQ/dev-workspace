# Dev Workspace

Monorepo Nx pour gérer des projets personnels. Angular utilise GraphQL pour afficher les projets avec leur propriétaire et pour créer un projet. Le client REST gère l’inscription, la connexion et la consultation d’une liste résumée. Les deux API utilisent le même service métier et une instance de `PrismaService` par processus.

## Versions validées

| Composant | Version |
| --- | --- |
| Nx | 24.1.0 |
| Angular, CLI et builder | 22.3.0 |
| NestJS et plateforme Express | 12.6.3 |
| Intégrations Nest GraphQL et Apollo | 14.2.2 |
| Apollo Server / Apollo Angular / Apollo Client | 5.5.2 / 14.2.0 / 4.3.8 |
| Prisma CLI / pilote `@prisma/orm-postgres` | 8.0.0-rc.36 / 8.0.0-rc.25 |
| PostgreSQL | 17 (Docker Compose) |
| TypeScript / esbuild serveur | 6.0.3 / 0.28.2 |
| GraphQL Code Generator CLI / client preset | 8.0.0 / 7.0.1 |

Prisma 8 est utilisé en **release candidate**. Les deux paquets Prisma suivent des numéros de publication distincts. Le projet utilise le contrat PSL v8, le client typé `@prisma/orm-postgres` et les migrations v8. La CLI génère le contrat et les fichiers de migration fournis. [Prisma ORM v8](https://www.prisma.io/docs/orm/v8)

Les dépendances sont verrouillées dans `pnpm-lock.yaml`. pnpm applique `strict-peer-deps`. Angular 22.3.0 embarque un parseur Oxc WebAssembly optionnel qui demande une préversion d’`@emnapi/core` incompatible avec son runtime WASM. Le remplacement ciblé aligne `@emnapi/core` et `@emnapi/runtime` sur `2.0.0-beta.3` dans ce paquet. Le registre confirme les contraintes Angular 22, Apollo et Nest utilisées ici. [Angular](https://www.npmjs.com/package/@angular/build/v/22.3.0) · [Apollo Angular](https://www.npmjs.com/package/apollo-angular/v/14.2.0) · [Nest Apollo](https://www.npmjs.com/package/@nestjs/apollo/v/14.2.2)

## Démarrage

Utiliser Node.js 24.15+ de la branche 24, ou Node.js 26, pnpm et Docker Compose.

```sh
pnpm install --frozen-lockfile
cp -n .env.example .env
openssl rand -hex 32
```

Reporter la valeur générée dans `JWT_SECRET` dans `.env`. Ensuite, depuis la racine du projet :

```sh
docker compose -f docker/docker-compose.yml up -d --wait
pnpm run db:migrate
pnpm run db:verify
```

Pour démarrer les deux serveurs dans le même terminal :

```sh
pnpm run "dev:start API and Web"
```

Pour les démarrer séparément, utiliser deux terminaux :

```sh
pnpm run dev:api
pnpm run dev:web
```

Dans `.env`, `API_PORT` définit le port de NestJS et la cible du proxy Angular. `WEB_PORT` définit le port du serveur de développement Angular. Redémarrer les serveurs après une modification.

Avec les valeurs de `.env.example`, ouvrir [Angular](http://localhost:4500), créer un compte avec un mot de passe d’au moins 12 caractères et ajouter un projet. Le bouton « Consulter la liste REST » lit les mêmes données via REST. La documentation API est disponible dans [Swagger](http://127.0.0.1:3300/docs) et le point d’accès GraphQL est [ici](http://127.0.0.1:3300/graphql).

## Structure

```text
apps/
  backend/nest-app/       Point d’entrée NestJS, export du schéma et tests d’authentification
  frontend/angular-app/  Point d’entrée Angular, proxy et tests unitaires
libs/
  backend/
    auth/                Inscription, connexion, JWT et garde REST/GraphQL
    database/            Contrat Prisma 8 actif, artefacts générés et PrismaService
    domain/              Règles métier et requêtes pour les projets
    graphql/             Résolveurs Code First, DataLoader et lecture du catalogue
    rest/                Contrôleurs, validation et DTO OpenAPI
  frontend/
    data-access/         Clients GraphQL et REST, opérations et types générés
    features/            Connexion et gestion des projets
    ui/                  Composants de présentation
  shared/
    types/               Contrats REST partagés
    utils/               Fonctions de normalisation partagées
prisma/                  Proposition de modèles répartis par domaine
migrations/
  app/                   Migration initiale, évolutions du schéma et références
  snapshots/             Instantanés des contrats associés aux migrations
docker/                  Configuration Docker Compose pour PostgreSQL
tools/
  build-api.mjs          Compilation et assemblage de l’API
  api.e2e.mjs            Test de bout en bout de l’API
angular.json             Configuration Angular CLI et cible de tests unitaires
graphql-codegen.ts       Configuration de la génération du client GraphQL
nx.json                  Configuration du workspace Nx
prisma.config.ts         Configuration Prisma 8 et chemin du contrat actif
vitest.config.ts         Configuration des suites NestJS unitaires et e2e
```

`Member` et `Project` forment une relation un-à-plusieurs. Le serveur déduit le propriétaire du JWT et limite les listes aux 100 premiers projets du compte. DataLoader regroupe les lectures de propriétaires au sein de chaque requête GraphQL. Les mots de passe sont salés et hachés avec scrypt. Le frontend garde le JWT en mémoire avec une expiration serveur d’une heure. Un rechargement de la page termine la session côté navigateur.

Le build serveur passe d’abord par `tsc` avec `emitDecoratorMetadata` pour les injections Nest, les DTO et le schéma Code First. esbuild assemble le JavaScript émis et garde les dépendances npm externes. Angular compile avec son builder `@angular/build:application`. Nx exporte le schéma GraphQL depuis les classes Nest sans démarrer le serveur, puis Code Generator produit les documents typés utilisés par Apollo Angular. Ces tâches s’exécutent sans connexion PostgreSQL lors du build.

## Commandes

```sh
pnpm run build           # Builds Nest et Angular, avec génération du contrat et des types
pnpm run codegen         # Régénère le schéma et les documents typés
pnpm test                # Tests unitaires NestJS et Angular (Vitest)
pnpm run test:integration # Compile et teste l’API via HTTP avec Node.js
pnpm run test:e2e         # Exécute le même scénario via Nx et Vitest
```

Les tests de bout en bout utilisent la base configurée par `.env` et y créent des comptes et projets de test. Utiliser la base locale de développement ou une base dédiée.

Pour une évolution du modèle, modifier `libs/backend/database/src/contract.prisma`, lancer `pnpm exec prisma contract emit`, puis `pnpm exec prisma migration plan --name nom-du-changement`. Relire les opérations générées avant `pnpm run db:migrate` et `pnpm run db:verify`. Versionner les migrations, leurs instantanés et les fichiers de contrat régénérés.
