# Dev Workspace

Lire [CODING-STANDARDS.md](CODING-STANDARDS.md) pour les choix d’architecture.
Utiliser pnpm et les cibles Nx du dépôt. Consulter les skills pertinents dans .agents/skills.
Pour créer, modifier ou revoir une fonctionnalité Angular, appliquer le skill
[angular-feature-signalstore](.agents/skills/angular-feature-signalstore/SKILL.md)
pour l’arborescence, les stores NgRx SignalStore et les API de `@ngrx-toolkit/core`.
Préserver les modifications locales et ne pas afficher les secrets des fichiers .env.

Pour les changements de code, exécuter `pnpm run lint` et
`pnpm run check:affected --base=HEAD` sur les changements locaux.
Pour une branche, choisir la base de comparaison appropriée. Si la sélection Nx ne couvre
pas la modification, exécuter les cibles concernées explicitement.
Rapporter les avertissements et les vérifications non exécutées.
