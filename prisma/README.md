# Contrat Prisma 8

Les fichiers `.prisma` de ce dossier constituent le contrat actif de l’API. Ils sont répartis par domaine. `members.prisma` définit les modèles `Member` et `Project`.

Depuis la racine du workspace, lancer `pnpm run db:emit` pour générer le contrat et ses types dans `libs/backend/database/src/generated`. Le dossier `prisma/migrations` contient l’historique des migrations, les références et les instantanés.
