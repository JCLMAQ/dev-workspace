# API REST

La bibliothèque `@workspace/backend-rest` expose les routes HTTP de `nest-app`. Son point d’entrée public exporte `ApiRestModule`, que l’application importe déjà dans son module racine.

## Démarrage

Depuis la racine du monorepo, lancer `pnpm exec nx serve nest-app` avec la configuration habituelle de l’application. L’API écoute par défaut sur `http://127.0.0.1:3300`. L’interface Swagger est disponible sur `/docs` et le document OpenAPI sur `/docs-json`.

## Routes

| Méthode et route | Accès | Réponse en cas de succès |
| --- | --- | --- |
| `POST /api/auth/register` | Public | `201` avec `{ "accessToken": "…" }` |
| `POST /api/auth/login` | Public | `200` avec `{ "accessToken": "…" }` |
| `GET /api/projects` | Jeton JWT | `200` avec les projets du membre, chacun avec `id` et `name` |
| `GET /api/health` | Public | `200` avec `{ "status": "ok" }` |

Pour l’inscription et la connexion, envoyer un corps JSON contenant `email` (adresse valide de 254 caractères maximum) et `password` (12 à 128 caractères). Le pipe global de `nest-app` rejette les champs supplémentaires. Pour lister les projets, envoyer l’en-tête `Authorization: Bearer <jeton>`.

## Organisation

| Emplacement | Rôle |
| --- | --- |
| [api-rest.module.ts](src/api-rest.module.ts) | Assemble les modules HTTP |
| [auth/](src/auth/) | Regroupe les routes d’inscription et de connexion et leurs DTO. Le contrôleur délègue à `AuthService` |
| [projects/](src/projects/) | Regroupe la route protégée par `JwtGuard` et son DTO de réponse. Le contrôleur délègue à `ProjectsService` |
| [health/](src/health/) | Expose la route publique de statut |
| [index.ts](src/index.ts) | Exporte `ApiRestModule` |

Pour ajouter une route, déclarer le contrôleur dans le module de sa fonctionnalité et placer les DTO à côté. Importer les modules qui fournissent les services requis. Voir la [documentation des contrôleurs NestJS](https://docs.nestjs.com/controllers).
