# Authentification NestJS

`@workspace/backend-auth` fournit l’inscription, la connexion et la vérification des jetons pour les API REST et GraphQL. `AuthService` utilise `DatabaseModule` pour accéder aux comptes et renvoie un objet `{ accessToken }` après une inscription ou une connexion réussie.

## Configuration

Définir `JWT_SECRET` dans l’environnement de l’application NestJS. Le module exige au moins 32 caractères au démarrage. Les jetons sont signés avec HS256, expirent après une heure et portent l’émetteur `dev-workspace`. [Démarrage du workspace](../../../README.md#démarrage)

## Utilisation

Importer `AuthModule` dans le module NestJS qui expose les contrôleurs ou les résolveurs concernés. Injecter `AuthService` pour appeler `register({ email, password })` ou `login({ email, password })`.

Appliquer `@UseGuards(JwtGuard)` aux contrôleurs, résolveurs ou méthodes à protéger. Le client transmet le jeton dans l’en-tête `Authorization: Bearer <jeton>`. Dans une méthode protégée, `@MemberId()` récupère l’identifiant du membre issu du jeton vérifié.

## Structure

| Fichier | Rôle |
| --- | --- |
| [auth.module.ts](src/auth.module.ts) | Déclaration des providers et configuration JWT |
| [auth.service.ts](src/auth.service.ts) | Inscription, connexion et émission des jetons |
| [jwt.guard.ts](src/jwt.guard.ts) | Vérification du jeton et ajout de l’identifiant à la requête |
| [member-id.decorator.ts](src/member-id.decorator.ts) | Lecture de l’identifiant du membre |
| [auth-request.ts](src/auth-request.ts) | Accès à la requête Express depuis les contextes HTTP et GraphQL |
| [password.ts](src/password.ts) | Hachage avec scrypt et vérification des mots de passe |
| [index.ts](src/index.ts) | Point d’entrée public de la bibliothèque |

## Tests

Depuis la racine du dépôt, lancer `pnpm exec nx test nest-app` pour compiler le backend et exécuter les tests unitaires existants.
