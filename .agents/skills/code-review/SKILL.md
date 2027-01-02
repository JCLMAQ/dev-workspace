---
name: code-review
description: Examiner un diff local ou une branche de dev-workspace pour une revue de code, de PR ou de conformité Nx et Angular. Réserver ce skill aux revues, hors implémentation ordinaire.
---

# Revue du monorepo

Lire AGENTS.md et CODING-STANDARDS.md à la racine. Déterminer le périmètre à partir de la demande.
Pour une branche avec base connue, comparer la base commune à HEAD avec `git diff <base>...HEAD`.
Pour les changements locaux, examiner `git diff HEAD` et les nouveaux fichiers listés par `git status --short`.
Ne pas modifier les fichiers pendant une revue seule.

Examiner séparément deux questions.
- Le comportement répond-il à la demande, y compris les erreurs, les changements de session et les requêtes simultanées ? Vérifier les tests qui démontrent ces propriétés.
- Les dépendances respectent-elles les frontières Nx et la durée de vie des stores ? Suivre les appels jusqu’aux services et vérifier les contrats REST et GraphQL concernés.

Reproduire les problèmes avec les contrôles ciblés disponibles. Distinguer une régression introduite par le diff d’une limite préexistante. Classer les constats avérés par gravité, avec fichier, ligne, scénario et correction minimale. Signaler les vérifications manquantes, même si aucun défaut n’est trouvé.
