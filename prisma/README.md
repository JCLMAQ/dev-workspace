# Contrat Prisma 8

Ce dossier contient le contrat PostgreSQL actif de l’API. La [configuration Prisma](../prisma.config.ts) charge les fichiers `prisma/**/*.prisma` et lit la connexion dans `DATABASE_URL`. La première ligne de chaque fichier de contrat doit être `// use prisma-8`.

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

Les migrations et la référence `db` sont dans [migrations/app](migrations/app). Les instantanés de contrat sont dans [migrations/snapshots](migrations/snapshots).

Relire les opérations générées avant d’appliquer la migration. Configurer la base cible comme indiqué dans le [guide de démarrage](../README.md#démarrage), puis lancer les commandes suivantes.

```sh
pnpm run db:migrate
pnpm run db:verify
```
