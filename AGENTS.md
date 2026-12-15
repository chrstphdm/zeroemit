# AGENTS.md — Zero Emit

Les règles communes du projet sont dans [CLAUDE.md](CLAUDE.md). Les lire intégralement, avec docs/STATUS.md, le jalon courant et les ADR applicables. Pour l'interface, lire aussi PRODUCT.md et DESIGN.md. Ne pas dupliquer ces règles dans ce fichier.

## Frontières et collaboration

- Lire l'[ADR 0022](docs/adr/0022-architectural-boundaries.md) (accepté), suivre #53 et respecter ses frontières pour les nouveaux travaux ; une décision contraire doit être discutée avant implémentation.
- Avant de modifier : identifier l'issue, lire les PR et commentaires liés, vérifier le HEAD et l'état de travail ; annoncer le périmètre. Ne pas écraser le travail non commité d'une autre session. Branches distinctes pour les travaux concurrents.
- Une issue par objectif ; PR courte et liée à l'issue. Ne jamais fusionner ni force-push sans accord de l'utilisateur.
- Fin de session : exécuter les vérifications disponibles, signaler explicitement celles non exécutées, mettre à jour docs/STATUS.md, pousser les commits autorisés et publier un compte rendu sur l'issue/PR (SHA, tests, résultats, limites et prochaine action).
- Pour une modification de dépendances, lancer `pnpm architecture:check`. Les contrôles actuels sont partiels ; vérifier en revue les imports, les types, les adaptateurs et la fidélité Nextflow.
- Ne pas introduire de métier dans les moteurs ou le socle réutilisable. Ne pas créer de nouveaux dépôts ni étendre le périmètre Nextflow sans décision explicite.

## Versions et releases

- Suivre [docs/RELEASING.md](docs/RELEASING.md) et l'[ADR 0030](docs/adr/0030-versions-et-livraison.md) (accepté).
- Titres de PR et sujets de commits en Conventional Commits (`feat`, `fix`, `docs`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`), vérifiés par `pr-conventions.yml`.
- Ne jamais modifier la version à la main : Release Please la tient. Une seule version applicative, celle du `package.json` racine.
- La bêta 0.1 vit sur `release/0.1`, issue de `40e72ea` (#97). Une correction y entre par cherry-pick (`-x`) d'un commit déjà fusionné sur `main`, dans une PR dédiée.
- L'intégration graphique cible `release/0.1`, pas `main` : `pages.yml` publie `main`. Elle renseigne `release/components.json` avec les SHA des moteurs et du pack.
- Aucun tag, aucune release, aucun déploiement sans l'accord explicite du propriétaire. Une GitHub Release ou un artefact de ce dépôt public n'est pas un canal privé.
- Toute action GitHub tierce est épinglée par SHA de commit ; chaque workflow déclare ses `permissions`.
