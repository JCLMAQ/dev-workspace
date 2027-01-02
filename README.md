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
```

À la première configuration, générer deux valeurs distinctes et les stocker chiffrées dans `.env`. Conserver la clé TOTP entre les déploiements pour que les secrets 2FA déjà enregistrés restent lisibles.

```sh
pnpm exec dotenvx set JWT_SECRET "$(openssl rand -hex 32)" -f .env
pnpm exec dotenvx set IAM_TOTP_KEY "$(openssl rand -hex 32)" -f .env
```

Depuis la racine du projet, démarrer PostgreSQL et Mailpit puis appliquer les migrations.

```sh
pnpm exec dotenvx run -- docker compose -f docker/docker-compose.yml up -d --wait
pnpm run db:migrate
pnpm run db:verify
```

Sur un nouveau checkout, `.env.example` fournit les valeurs initiales. Pour chiffrer les paramètres PostgreSQL avec une clé propre au workspace, lancer `pnpm exec dotenvx encrypt -k POSTGRES_PORT DATABASE_URL`. Dotenvx écrit la clé publique dans `.env` et la clé privée dans `.env.keys`, qui est ignoré par Git. Garder les deux fichiers ensemble pour le déchiffrement.

En développement, `IAM_SMTP_URL=smtp://127.0.0.1:1025` et `IAM_MAIL_FROM=no-reply@dev-workspace.test` dirigent les courriels IAM vers [Mailpit](http://127.0.0.1:8025). Avec un `.env` existant, ajouter ces deux variables si elles manquent. Dans un environnement qui doit délivrer les courriels, renseigner l’URL SMTP avec TLS et l’adresse d’envoi autorisée par le fournisseur. [Guide Mailpit](docker/README.md)

Pour donner accès aux routes d’administration, renseigner `USER_ADMIN_USER_IDS` avec les identifiants `User.id` autorisés, séparés par des virgules. Une liste vide refuse l’accès à tous les comptes. [Configuration et routes IAM](libs/backend/auth/README.md)

Pour démarrer les deux serveurs avec Portless, utiliser Node.js 24 ou une version ultérieure.

```sh
pnpm run dev:start
```

Portless attribue les ports automatiquement. Le premier lancement HTTPS peut demander une autorisation système pour le proxy et son certificat local.

| Service | Adresse HTTPS dans le checkout principal |
| --- | --- |
| Application Angular | <https://web.dev-workspace.localhost> |
| API NestJS | <https://api.dev-workspace.localhost> |
| Documentation Swagger | <https://api.dev-workspace.localhost/docs> |
| GraphQL | <https://api.dev-workspace.localhost/graphql> |

Pour démarrer les deux serveurs avec les ports configurés dans `.env` :

```sh
pnpm run "dev:start Api and Web"
```

Pour les démarrer séparément, utiliser deux terminaux :

```sh
pnpm run dev:api
pnpm run dev:web
```

Dans `.env`, `API_PORT` définit le port de NestJS et la cible du proxy Angular. `WEB_PORT` définit le port du serveur de développement Angular. Redémarrer les serveurs après une modification.

Avec les valeurs de `.env.example`, ouvrir [Angular](http://localhost:4500), créer un compte avec un mot de passe d’au moins 12 caractères et ajouter un projet. Le bouton « Consulter la liste REST » lit les mêmes données via REST. La documentation API est disponible dans [Swagger](http://127.0.0.1:3500/docs) et le point d’accès GraphQL est [ici](http://127.0.0.1:3500/graphql).

Dans Angular, l’écran de connexion permet de saisir un code 2FA et d’utiliser les codes reçus par e-mail pour la récupération ou la validation d’un compte. Une fois connecté, **Sécurité du compte** permet de demander la validation, de configurer la 2FA et de gérer les clés API. Le client renouvelle les jetons pour les appels REST et GraphQL. La session est conservée en mémoire et une actualisation complète de la page nécessite une nouvelle connexion.

### Prévisualiser un thème Material

Lancer `pnpm dev:web`, puis saisir `http://localhost:4500` (ou le port `WEB_PORT` configuré) dans **Live Preview** de [Material Theme Builder](https://www.materialthemebuilder.com/builder/). Cliquer sur **Connect** et observer les changements dans la fenêtre ouverte par le Builder. Seule cette fenêtre reçoit les mises à jour. L’aperçu fonctionne en développement et ne modifie pas les préférences enregistrées.

## Identification et sécurité des comptes

Le [guide d’identification](libs/backend/auth/README.md) décrit les parcours de connexion, la récupération du compte, la 2FA, les sessions et les clés API.

## Structure

```text
apps/
  backend/nest-app/       Point d’entrée NestJS, export du schéma et tests d’authentification
  frontend/angular-app/  Point d’entrée Angular, proxy et tests unitaires
libs/
  backend/
    auth/                Sessions, 2FA, récupération, validation d’adresse et clés API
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
prisma/                  Contrat Prisma 8 réparti par domaine
  migrations/
    app/                 Migration initiale, évolutions du schéma et références
    snapshots/           Instantanés des contrats associés aux migrations
docker/                  Configuration Docker Compose pour PostgreSQL
scripts/
  integration.mjs        Point d’entrée du test d’intégration avec Node.js
tools/
  build-api.mjs          Compilation et assemblage de l’API
  api.e2e.mjs            Point d’entrée Vitest du test de bout en bout
  api.integration.mjs    Scénario HTTP partagé par les deux commandes
angular.json             Configuration Angular CLI et cible de tests unitaires
graphql-codegen.ts       Configuration de la génération du client GraphQL
nx.json                  Configuration du workspace Nx
prisma.config.ts         Configuration Prisma 8, génération et migrations
vitest.config.ts         Configuration des suites NestJS unitaires et e2e
```

`Member` et `Project` forment une relation un-à-plusieurs. Le serveur déduit le propriétaire du JWT et limite les listes aux 100 premiers projets du compte. DataLoader regroupe les lectures de propriétaires au sein de chaque requête GraphQL. Les mots de passe sont salés et hachés avec scrypt. Le frontend garde le JWT en mémoire avec une expiration serveur d’une heure. Un rechargement de la page termine la session côté navigateur.

Le build serveur passe d’abord par `tsc` avec `emitDecoratorMetadata` pour les injections Nest, les DTO et le schéma Code First. esbuild assemble le JavaScript émis et garde les dépendances npm externes. Angular compile avec son builder `@angular/build:application`. Nx exporte le schéma GraphQL depuis les classes Nest sans démarrer le serveur, puis Code Generator produit les documents typés utilisés par Apollo Angular. Ces tâches s’exécutent sans connexion PostgreSQL lors du build.

## Commandes

```sh
pnpm run build           # Builds Nest et Angular, avec génération du contrat et des types
pnpm run codegen         # Régénère le schéma et les documents typés
pnpm test                # Tests unitaires NestJS et Angular (Vitest)
```

## Tests d’intégration de l’API

Configurer `.env` comme indiqué dans [Démarrage](#démarrage), puis démarrer PostgreSQL et appliquer les migrations. Depuis la racine du workspace, lancer la commande suivante.

```sh
pnpm run test:integration
```

La commande compile l’API NestJS, charge `.env` avec `dotenvx` et exécute le scénario avec `node:test`. Le test démarre sa propre instance de l’API sur un port local attribué automatiquement et l’arrête en fin d’exécution. `pnpm run test:e2e` exécute le même scénario via Nx et Vitest.

Le scénario vérifie les comportements suivants.

- Inscription et connexion, avec rejet d’une adresse e-mail invalide, d’une inscription en double et d’un mot de passe incorrect.
- Refus des requêtes non authentifiées sur les routes de projets REST et GraphQL.
- Création et lecture d’un projet via GraphQL, lecture du même projet via REST et isolation entre comptes.
- Rotation du jeton de renouvellement, enrôlement 2FA, validation d’adresse, réinitialisation du mot de passe et cycle de vie des clés API. Le scénario capture les courriels avec son propre serveur SMTP local.
- Réponse de `/api/health` et disponibilité du document OpenAPI sur `/docs-json`.

Chaque exécution crée des comptes et un projet qui restent dans la base PostgreSQL configurée. Utiliser la base locale de développement ou une base dédiée aux tests.

## Évolution du modèle

Pour une évolution du modèle, modifier les fichiers `prisma/**/*.prisma` concernés, lancer `pnpm exec prisma contract emit`, puis `pnpm exec prisma migration plan --name nom-du-changement`. Relire les opérations générées avant `pnpm run db:migrate` et `pnpm run db:verify`. Versionner les migrations et leurs instantanés sous `prisma/migrations`, ainsi que les fichiers de contrat régénérés dans `libs/backend/database/src/generated`.

## Qualité et revue

Les [conventions de développement](CODING-STANDARDS.md) complètent les règles Nx.
Le skill local [code-review](.agents/skills/code-review/SKILL.md) couvre les changements
de branche et le travail non commité.

| Commande | Périmètre |
| --- | --- |
| `pnpm run lint` | ESLint, frontières Nx, Stylelint et tests des règles locales |
| `pnpm run lint:styles` | CSS et SCSS du frontend |
| `pnpm run test:lint` | Tests des règles ESLint dans tools/eslint |
| `pnpm run check:affected --base=HEAD` | Types, tests et builds des projets touchés localement |
| `pnpm nx test angular-app` | Tests Angular, dont axe-core sur l’accueil et la connexion |

Les règles Angular et NgRx démarrent en avertissement. Les seuils de revue sont de
200 lignes par fichier de composant, 80 pour un template intégré et 400 lignes de code
par store ou coordinateur. Pour durcir une règle, corriger les cas existants puis
passer sa sévérité à error dans eslint.config.mjs.

Le [workflow de qualité](.github/workflows/quality.yml) exécute le lint global puis
compare le commit courant à la base de la PR ou au précédent état de la branche.
Sans base disponible, il vérifie les deux applications. Les tests d’intégration
PostgreSQL et les tests API de bout en bout restent des commandes distinctes.
