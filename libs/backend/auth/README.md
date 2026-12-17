# Identification et sécurité des comptes

`@workspace/backend-auth` fournit l’inscription, la connexion et la vérification des jetons pour les API REST et GraphQL. `AuthService` utilise `DatabaseModule` pour accéder aux comptes `User` via Prisma 8 et renvoie `{ accessToken, refreshToken }` après une inscription ou une connexion réussie.

## Se connecter dans l’application

1. Depuis l’accueil, sélectionner **Se connecter**. Pour un nouveau compte, sélectionner **Créer un compte**, puis saisir une adresse e-mail et un mot de passe de 12 à 128 caractères. L’inscription ouvre directement une session.
2. Pour un compte existant, saisir l’adresse et le mot de passe. Si la double authentification est active, saisir aussi le code à six chiffres de l’application d’authentification.
3. Une fois connecté, **Mes projets** ouvre les projets du compte et **Sécurité du compte** donne accès aux réglages de sécurité.

| Besoin | Parcours dans l’interface |
| --- | --- |
| Réinitialiser le mot de passe | Depuis la connexion, sélectionner **Mot de passe oublié**, demander un code par e-mail, puis saisir ce code et le nouveau mot de passe. Le code expire après 30 minutes et sert une seule fois. La réinitialisation impose une nouvelle connexion et conserve la 2FA active. |
| Valider l’adresse e-mail | Dans **Sécurité du compte**, sélectionner **Envoyer un code**, puis coller le code reçu et sélectionner **Valider l’adresse**. Le code expire après 24 heures et sert une seule fois. La validation est requise pour créer et utiliser des clés API. |
| Activer la 2FA | Dans **Sécurité du compte**, saisir le mot de passe actuel et sélectionner **Configurer la 2FA**. Ajouter la clé affichée à un compte TOTP dans l’application d’authentification, puis saisir un code et sélectionner **Activer la 2FA**. La configuration expire après 10 minutes. L’activation impose une nouvelle connexion et invalide les clés API précédentes. |
| Gérer les clés API | Dans **Sécurité du compte**, sélectionner **Créer une clé**, **Afficher les clés** ou **Révoquer**. Copier la valeur de la clé à sa création, lorsqu’elle est affichée. La clé expire après 90 jours et donne accès à la lecture des projets du compte. |
| Se déconnecter | Sélectionner **Déconnexion** dans le menu. Angular efface les jetons en mémoire. Un jeton d’accès déjà émis peut rester valide côté serveur jusqu’à son expiration. |

La demande de récupération affiche une réponse générique. Pour retrouver un code déjà reçu, utiliser **J’ai un code de récupération** ou **J’ai un code de validation** selon le cas. Le parcours 2FA disponible dans l’interface couvre la configuration et l’activation.

## Configuration

Définir `JWT_SECRET` dans l’environnement de l’application NestJS. Le module exige au moins 32 octets au démarrage. Les jetons d’accès sont signés avec HS256, expirent après 15 minutes et portent l’émetteur `dev-workspace` et l’audience `dev-workspace-api`. [Démarrage du workspace](../../../README.md#démarrage)

Les routes d’administration des utilisateurs lisent `USER_ADMIN_USER_IDS`, une liste de valeurs `User.id` séparées par des virgules. Une liste vide refuse l’accès à tous les comptes. Les anciens identifiants `Member.id` doivent être remplacés par les `User.id` des comptes autorisés.

## Intégration REST et GraphQL

Importer `AuthModule` dans le module NestJS qui expose les contrôleurs ou les résolveurs concernés. Injecter `AuthService` pour appeler `register({ email, password })` ou `login({ email, password, code })`. Fournir `code` lorsque la 2FA est activée.

Le guard JWT s’applique par défaut aux routes REST et aux résolveurs GraphQL. Déclarer `@Public(true)` sur les points d’entrée publics. Le client transmet le jeton dans l’en-tête `Authorization: Bearer <jeton>`. Dans une méthode protégée, `@UserId()` récupère le `User.id` authentifié. `@MemberId()` récupère l’identifiant du membre associé au `User` authentifié pour les projets.

Angular conserve les deux jetons en mémoire et renouvelle automatiquement le jeton d’accès lors des requêtes protégées. Un rechargement complet de la page nécessite une nouvelle connexion.

Envoyer `{ refreshToken }` à `POST /api/auth/refresh-tokens` pour renouveler la session. Le serveur stocke une empreinte et remplace le jeton à chaque utilisation. Une nouvelle connexion remplace également le jeton de renouvellement précédent. Le renouvellement expire après sept jours d’inactivité.

Les routes d’authentification limitent chaque adresse IP à dix requêtes par minute par route et par instance.

Après la migration Prisma 8, la première connexion réussie d’un ancien `Member` transfère son hash vers `UserSecret` et conserve son identifiant de propriétaire. Une adresse déjà associée à un `User` et à un `Member` distinct nécessite un rapprochement explicite. Les jetons d’accès émis avant cette mise à jour nécessitent une nouvelle connexion.

## Protection du compte et clés API

- Pour la 2FA, définir `IAM_TOTP_KEY` à 32 octets encodés en 64 caractères hexadécimaux. Conserver cette clé entre les déploiements pour que les secrets TOTP restent lisibles. Appeler `POST /api/auth/2fa/start` avec le mot de passe, puis `POST /api/auth/2fa/confirm` avec `enrollment` et le premier `code`. Une nouvelle connexion avec le code TOTP est ensuite nécessaire. Les codes déjà utilisés sont refusés.
- Configurer `IAM_SMTP_URL` et `IAM_MAIL_FROM` pour activer les courriels. En développement, les valeurs de `.env.example` dirigent les courriels vers [Mailpit](http://127.0.0.1:8025). En production, utiliser SMTP avec TLS. Les courriels contiennent un code à soumettre dans le corps d’une requête. Le serveur stocke uniquement son empreinte. Les demandes renvoient `202` une fois acceptées par le processus, sans attendre la livraison. Une demande peut être renouvelée après un échec.
- Demander la récupération avec `POST /api/auth/forgot-password` et `email`, puis envoyer `token` et `password` à `POST /api/auth/reset-password`. La transaction invalide les sessions et les clés API précédentes. La 2FA reste active. Un ancien compte `Member` doit avoir effectué sa première connexion de migration pour utiliser ce parcours.
- Demander la validation d’adresse avec une session sur `POST /api/auth/account-validation/request`, puis soumettre le `token` sur `POST /api/auth/account-validation/confirm`. La validation est requise pour émettre et utiliser une clé API.
- Les clés s’émettent sur `POST /api/auth/api-keys`, se listent sur `GET /api/auth/api-keys` et se révoquent sur `DELETE /api/auth/api-keys/:id`. Seule la réponse de création contient le secret. Les clés expirent après 90 jours et sont acceptées via `X-API-Key` sur `GET /api/projects`, pour les projets du compte propriétaire.

## Référence des routes REST

| Méthode et route | Accès | Corps JSON |
| --- | --- | --- |
| `POST /api/auth/register` | Public | `email`, `password` |
| `POST /api/auth/login` | Public | `email`, `password`, `code` si la 2FA est active |
| `POST /api/auth/refresh-tokens` | Jeton de renouvellement | `refreshToken` |
| `POST /api/auth/forgot-password` | Public | `email` |
| `POST /api/auth/reset-password` | Code de récupération | `token`, `password` |
| `POST /api/auth/account-validation/request` | JWT d’accès | Aucun champ |
| `POST /api/auth/account-validation/confirm` | Code de validation | `token` |
| `POST /api/auth/2fa/start` | JWT d’accès | `password` |
| `POST /api/auth/2fa/confirm` | JWT d’accès | `enrollment`, `code` |
| `POST /api/auth/api-keys` | JWT d’accès et adresse validée | Aucun champ |
| `GET /api/auth/api-keys` | JWT d’accès | Aucun |
| `DELETE /api/auth/api-keys/:id` | JWT d’accès du propriétaire | Aucun |
| `GET /api/projects` | JWT d’accès ou clé dans `X-API-Key` | Aucun |

[Contrôleur d’authentification](../rest/src/auth/auth.controller.ts) · [Client Angular](../../frontend/data-access/src/rest/api.ts)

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

Depuis la racine du dépôt, lancer `pnpm exec nx test nest-app` pour compiler le backend et exécuter les tests unitaires. Les parcours IAM complets utilisent PostgreSQL et un SMTP local de test. [Tests d’intégration de l’API](../../../README.md#tests-dintégration-de-lapi)
