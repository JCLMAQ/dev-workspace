# Mailpit dans dev-workspace

Mailpit capture les courriels envoyés par le backend IAM en développement. La boîte de réception est accessible sur [http://127.0.0.1:8025](http://127.0.0.1:8025). Avec la configuration locale du projet, les messages restent dans Mailpit.

## Démarrer Mailpit

Depuis la racine du dépôt, avec Docker en cours d’exécution :

```sh
docker compose -f docker/docker-compose.yml up -d mailpit
docker compose -f docker/docker-compose.yml ps mailpit
```

Le fichier Compose publie le SMTP sur `127.0.0.1:1025` et la boîte de réception sur `127.0.0.1:8025`. La commande de démarrage de l’ensemble des services, décrite dans le [README racine](../README.md#démarrage), démarre aussi Mailpit.

## Configurer le backend

[.env.example](../.env.example) contient les paramètres locaux :

```dotenv
IAM_SMTP_URL=smtp://127.0.0.1:1025
IAM_MAIL_FROM=no-reply@dev-workspace.test
```

Si le `.env` existe déjà et que ces variables manquent, les ajouter avec Dotenvx, puis redémarrer le backend.

```sh
pnpm exec dotenvx set IAM_SMTP_URL smtp://127.0.0.1:1025 -f .env
pnpm exec dotenvx set IAM_MAIL_FROM no-reply@dev-workspace.test -f .env
pnpm run dev:api
```

PostgreSQL doit être démarré et les migrations Prisma doivent avoir été appliquées avant de tester les parcours IAM.

## Tester un courriel IAM

Les exemples utilisent le port d’API par défaut, `3500`. Remplacer les adresses et jetons d’exemple par ceux d’un compte de test local.

### Récupération du mot de passe

Demander un code pour l’adresse d’un compte existant :

```sh
curl -i http://127.0.0.1:3500/api/auth/forgot-password \
  -H 'Content-Type: application/json' \
  -d '{"email":"compte-test@example.test"}'
```

Ouvrir Mailpit, copier le code reçu puis l’envoyer dans le champ `token` avec le nouveau mot de passe :

```sh
curl -i http://127.0.0.1:3500/api/auth/reset-password \
  -H 'Content-Type: application/json' \
  -d '{"token":"CODE_REÇU","password":"nouvelle-phrase-de-passe-de-test"}'
```

Une réinitialisation réussie renvoie `204`.

### Validation de l’adresse

Se connecter avec un compte dont l’adresse reste à valider, puis envoyer son jeton d’accès dans l’en-tête `Authorization` :

```sh
curl -i -X POST http://127.0.0.1:3500/api/auth/account-validation/request \
  -H 'Authorization: Bearer JETON_D_ACCES'
```

Copier le code reçu dans Mailpit et le soumettre :

```sh
curl -i http://127.0.0.1:3500/api/auth/account-validation/confirm \
  -H 'Content-Type: application/json' \
  -d '{"token":"CODE_REÇU"}'
```

Une validation réussie renvoie `204`. Les deux demandes d’envoi renvoient `202` avant la livraison. Pour les règles d’expiration et de session, voir le [README du module Auth](../libs/backend/auth/README.md#protection-du-compte-et-clés-api).

## Si aucun message n’apparaît

- Vérifier que Mailpit tourne avec `docker compose -f docker/docker-compose.yml ps mailpit`.
- Vérifier le port de l’API, ainsi que `IAM_SMTP_URL` et `IAM_MAIL_FROM` dans le `.env` chargé par le backend. Redémarrer NestJS après un changement.
- Vérifier que le compte existe. Pour la validation, vérifier que l’adresse est encore en attente. Le statut `202` confirme la prise en charge de la demande.
- Consulter les journaux du backend et les journaux SMTP :

```sh
docker compose -f docker/docker-compose.yml logs --tail=50 mailpit
```

Pour arrêter uniquement Mailpit :

```sh
docker compose -f docker/docker-compose.yml stop mailpit
```
