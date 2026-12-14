# AGENTS.md — Zero Emit

Les règles communes du projet sont dans [CLAUDE.md](CLAUDE.md). Les lire intégralement, avec docs/STATUS.md, le jalon courant et les ADR applicables. Pour l'interface, lire aussi PRODUCT.md et DESIGN.md. Ne pas dupliquer ces règles dans ce fichier.

## Frontières et collaboration

- Lire la proposition [ADR 0022](docs/adr/0022-architectural-boundaries.md), suivre #53 et respecter les frontières proposées pour les nouveaux travaux ; une décision contraire doit être discutée avant implémentation.
- Avant de modifier : identifier l'issue, lire les PR et commentaires liés, vérifier le HEAD et l'état de travail ; annoncer le périmètre. Ne pas écraser le travail non commité d'une autre session. Branches distinctes pour les travaux concurrents.
- Une issue par objectif ; PR courte et liée à l'issue. Ne jamais fusionner ni force-push sans accord de l'utilisateur.
- Fin de session : exécuter les vérifications disponibles, signaler explicitement celles non exécutées, mettre à jour docs/STATUS.md, pousser les commits autorisés et publier un compte rendu sur l'issue/PR (SHA, tests, résultats, limites et prochaine action).
- Pour une modification de dépendances, lancer `pnpm architecture:check`. Les contrôles actuels sont partiels ; vérifier en revue les imports, les types, les adaptateurs et la fidélité Nextflow.
- Ne pas introduire de métier dans les moteurs ou le socle réutilisable. Ne pas créer de nouveaux dépôts ni étendre le périmètre Nextflow sans décision explicite.
