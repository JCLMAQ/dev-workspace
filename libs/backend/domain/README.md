# Domaine des projets

La bibliothèque `@workspace/backend-domain` centralise les opérations sur les projets utilisées par les API REST et GraphQL. `ProjectsService` accède aux données via `PrismaService`, fourni par `DatabaseModule`.

## Utilisation

Importer `DomainModule` depuis `@workspace/backend-domain` dans le module NestJS consommateur, puis injecter `ProjectsService` dans le contrôleur, le résolveur ou le provider.

- `list(ownerId)` retourne jusqu’à 100 projets du propriétaire, triés par identifiant croissant.
- `create(ownerId, rawName)` retire les espaces aux extrémités du nom, vérifie qu’il contient de 1 à 100 caractères et crée le projet pour ce propriétaire.
- `members(ids)` récupère les identifiants et adresses e-mail des membres en une seule requête. Le DataLoader GraphQL l’utilise pour résoudre les propriétaires des projets.

Les contrôleurs REST et les résolveurs GraphQL transmettent l’identifiant du membre authentifié aux opérations sur ses projets.

## Structure

| Fichier | Rôle |
| --- | --- |
| [domain.module.ts](src/domain.module.ts) | Importe `DatabaseModule`, déclare et exporte `ProjectsService` |
| [projects.service.ts](src/projects.service.ts) | Regroupe les opérations sur les projets et la recherche groupée de membres |
| [index.ts](src/index.ts) | Expose l’API publique de la bibliothèque |
