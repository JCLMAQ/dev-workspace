# Prisma 8 et PostgreSQL

Ce dossier contient le contrat PostgreSQL actif de l’API. La [configuration Prisma](../prisma.config.ts) charge les fichiers `prisma/**/*.prisma` et lit la connexion dans `DATABASE_URL`. Chaque fichier de contrat commence par la directive `// use prisma-8`.

## Scripts disponibles

Lancer les scripts depuis la racine du dépôt. Les noms et les commandes proviennent de [package.json](../package.json). Conserver les guillemets autour des noms qui contiennent des espaces.

| Script | Commande sous-jacente | Effet |
| --- | --- | --- |
| `pnpm run db:docker:up` | `docker compose … up -d --build` via Dotenvx | Démarre PostgreSQL 18 en arrière-plan avec la [configuration Docker Compose](../docker/docker-compose.yml). |
| `pnpm run db:docker:down` | `docker compose … down` via Dotenvx | Arrête et supprime le conteneur. Les données restent dans le volume nommé. |
| `pnpm run db:emit` | `prisma contract emit` via Dotenvx | Régénère les fichiers du contrat utilisés par l’API. |
| `pnpm run db:init` | `prisma db init` via Dotenvx | Applique directement le contrat généré à une base vide et enregistre sa signature Prisma. |
| `pnpm run "db:from Empty"` | `prisma migration plan --from @empty --name init` | Génère sur disque une migration initiale nommée `init` à partir d’un schéma vide. |
| `pnpm run db:migrate` | `prisma db migrate --advance-ref db` via Dotenvx | Applique les migrations nécessaires à la base ciblée par `DATABASE_URL` et met à jour la référence locale `db` après application. |
| `pnpm run db:verify` | `prisma db verify` via Dotenvx | Vérifie que le schéma et la signature de la base correspondent au contrat généré. |
| `pnpm run db:studio` | `prisma studio` via Dotenvx | Ouvre Prisma Studio pour consulter et modifier les données de la base ciblée par `DATABASE_URL`. |
| `pnpm run "prisma skills"` | `pnpm prisma skills` | Affiche l’aide des commandes de gestion des skills Prisma pour les agents de code. |
| `pnpm run "prisma skills sync"` | `pnpm prisma skills sync` | Copie les skills fournies par les paquets Prisma installés dans `.agents/skills`. |

## Démarrer la base locale

Installer les dépendances et configurer `.env` à partir de [l’exemple](../.env.example). PostgreSQL écoute par défaut sur `127.0.0.1:55432`. Si `POSTGRES_PORT` change, reporter aussi le nouveau port dans `DATABASE_URL`.

```sh
pnpm run db:docker:up
```

Une fois PostgreSQL prêt, appliquer les migrations fournies avec le dépôt et vérifier le résultat.

```sh
pnpm run db:migrate
pnpm run db:verify
```

Pour un contrat qui démarre sans historique de migrations, lancer `db:emit` puis `pnpm run "db:from Empty"` pour créer la migration initiale. Le script `db:init` sert à initialiser directement une base vide depuis le contrat généré, dans un flux sans rejeu de migrations.

Une fois la base démarrée, lancer `pnpm run db:studio`. Studio est accessible à l’adresse `http://localhost:5555` si le port est libre. Arrêter Studio avec `Ctrl+C`.

## Modèles par domaine

| Fichier | Principaux modèles |
| --- | --- |
| [content.prisma](content.prisma) | Publications, catégories, commentaires et stories |
| [dictionary.prisma](dictionary.prisma) | Langues, mots, traductions et étiquettes |
| [identity.prisma](identity.prisma) | Utilisateurs, profils, coordonnées et authentification |
| [media.prisma](media.prisma) | Fichiers et images |
| [members.prisma](members.prisma) | Membres et projets de l’API |
| [organizations.prisma](organizations.prisma) | Organisations, groupes et paramètres |
| [work.prisma](work.prisma) | Tâches, todos et affectations |

## Faire évoluer le contrat

Depuis la racine du workspace, modifier les fichiers concernés, puis régénérer le contrat et préparer la migration.

```sh
pnpm run db:emit
pnpm exec prisma migration plan --name nom-du-changement
```

La génération écrit `contract.json` et `contract.d.ts` dans [libs/backend/database/src/generated](../libs/backend/database/src/generated). Versionner ces deux fichiers avec les changements de contrat, la migration et ses instantanés.

La planification part de la référence `db` lorsqu’elle existe et calcule les opérations jusqu’au contrat généré. Les migrations et la référence `db` sont dans [migrations/app](migrations/app). Les instantanés de contrat sont dans [migrations/snapshots](migrations/snapshots).

Relire les opérations générées avant d’appliquer la migration. Configurer la base cible comme indiqué dans le [guide de démarrage](../README.md#démarrage), puis lancer les commandes suivantes.

```sh
pnpm run db:migrate
pnpm run db:verify
```
