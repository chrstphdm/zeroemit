# STATUS — journal d'avancement

À lire en début de session, à compléter en fin de session (entrée la plus récente en haut).

## État actuel

- **Phase** : jalon 0 commencé ; squelette du monorepo en place.
- **Jalon en cours** : jalon 0. Étape 1 en PR (`chore/monorepo-setup`) ; étape 2 validée dans Codespaces (`chore/devcontainer`, PR empilée sur l'étape 1).
- **Décidé** : architecture hybride (0001), syntaxe stricte (0002), licences (0004), inspiration sans copie (0005), univers carte en tuiles (0006), nom Zero Emit (0007), classement sans serveur (0008).
- **En attente** : framework du jeu (ADR 0003), disponibilité GitHub et domaine du nom, mode de soumission au classement.

## Prochaine étape

Jalon 0, dans cet ordre :

1. ~~Monorepo pnpm + TypeScript strict + vitest + GitHub Actions.~~ Fait.
2. ~~Devcontainer (Java, Nextflow épinglé ≥ 26.04, nf-test, Docker, Node, pnpm) et `.nextflow-version`.~~ Fait, validé dans Codespaces : `check.sh` passe en entier, `pnpm test` vert.
3. Vérifier que `levels/examples/04-join-terrain.yaml` passe `nextflow lint` (starter et solution) et que sa solution produit bien les lignes attendues avec le vrai Nextflow (après écriture des tuiles dans `map/tiles/`). **Jamais vérifié à ce jour** : corriger l'exemple si besoin.
4. `packages/levels` + `schemas/level.schema.json`.
5. Évaluer tree-sitter-nextflow, écrire l'ADR « analyseur syntaxique ».
6. Simulateur minimal et premier cas de conformité.

## Journal

### 2026-12-08 — Jalon 0, étape 2 : devcontainer

- `.nextflow-version` : **26.10.7** (dernière stable au 2026-12-08 ; syntaxe stricte par défaut depuis 26.04).
- `.devcontainer/devcontainer.json` : Ubuntu 24.04, Java 21 Temurin (Nextflow accepte 17 à 26), Node 24, docker-in-docker ; extensions Nextflow, Vitest, YAML.
- `post-create.sh` installe les versions lues dans le dépôt : Nextflow par l'artefact `-dist` de la release (lanceur autonome, aucun téléchargement au premier lancement), nf-test 0.9.5 depuis la release GitHub (pas de `curl | bash`), pnpm par Corepack depuis `packageManager`, puis `pnpm install --frozen-lockfile`.
- `check.sh` vérifie Java, Nextflow (version exacte), nf-test, Node (majeure de `.nvmrc`), pnpm (version exacte), démon Docker (attente jusqu'à 30 s). Lancé après la création et à chaque démarrage.
- **Vérifié localement** : syntaxe et shellcheck des scripts, JSON valide, URLs de téléchargement résolues, contenu de l'archive nf-test, contrôles Node et pnpm sous Node 24. **Non vérifié** : le conteneur lui-même (pas de Docker sur le poste) ; la sortie exacte de `nextflow -v` est supposée de la forme `nextflow version 26.10.7.<build>`.
- **Piège** : le token `gh` du poste n'a pas le scope `workflow`, donc impossible de pousser `.github/workflows/ci.yml` (`gh auth refresh -s workflow` à faire par l'utilisateur).
- **Testé dans Codespaces (1er essai)** : Java 21, Nextflow 26.10.7 (`nextflow version 26.10.7.15252`), nf-test 0.9.5, Node 24.23 OK. **Piège** : la feature Node active Corepack, dont le raccourci `pnpm` demande une confirmation avant de télécharger la version de `packageManager` ; `check.sh` masquait la question et bloquait. Corrigé : pnpm s'installe par `corepack install`, `COREPACK_ENABLE_DOWNLOAD_PROMPT=0` est posé dans le conteneur, et `check.sh` lance chaque outil sans entrée clavier, avec 30 s maximum.
- **Validé dans Codespaces (2e essai, après reconstruction)** : Java 21, Nextflow 26.10.7, nf-test 0.9.5, Node 24.23, pnpm 12.26.0, Docker 29.10 ; `pnpm test` vert.
- Les stations (`conformance/stations/`) prévues dans le devcontainer par `05-mode-local.md` n'existent pas encore : à ajouter au jalon 1.

### 2026-12-08 — Jalon 0, étape 1 : monorepo

- Monorepo pnpm 12 (`packageManager` épinglé), TypeScript 7 strict (`tsconfig.base.json` : `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `verbatimModuleSyntax`), références de projet (`tsc -b`).
- Paquets squelettes `@zeroemit/levels` et `@zeroemit/sim`, avec un test chacun. `game` et `cli` viendront à leur jalon.
- `packages/sim` compile avec `lib: ES2023` et `types: []` : ni DOM ni API Node. Vérifié : `document` y est refusé à la compilation.
- Les tests sont exclus du build et vérifiés à part (`tsconfig.test.json`, sans émission).
- vitest 5 à la racine (`vitest.config.ts`), CI GitHub Actions (`.github/workflows/ci.yml`) : install, typecheck, test, Node 24.
- Node 24 épinglé (`.nvmrc`, `engines`, CI via `node-version-file`) pour aligner local et CI.
- ADR 0004 accepté : `LICENSE` (Apache-2.0, texte officiel) et `LICENSE-CONTENT` (CC BY 4.0, texte officiel précédé d'une note de portée).
- **Pièges** : pnpm n'est pas installé sur le poste de développement (utiliser `npx pnpm@12.26.0`) ; vitest 5 ne supporte pas Node 25. Java, Nextflow et Docker sont absents du poste : les étapes 2 et 3 se vérifient dans le devcontainer (Codespaces) ou en CI.
- Code Nextflow des niveaux (starter, solution, tests nf-test) sous Apache-2.0 ; textes et données sous CC BY 4.0. Précisé dans `LICENSE-CONTENT`, le README, l'ADR 0004 et `08-stack-licences.md`.
- `CLAUDE.md` : échanges avec l'utilisateur en français ; code, identifiants, commentaires et commits en anglais.

### 2026-12-08 — Univers, nom et classement

- Projet renommé de « nf-quest » en **Zero Emit** (`zeroemit`).
- Univers décidé : une carte en tuiles à dépolluer ; chaque concept Nextflow naît d'un problème sur la carte ; progression par passage à l'échelle ; aucune biologie requise.
- Glossaire des polluants, stations et terrains dans `02-univers.md`.
- Simulateur : relevés JSON de tuiles, stations virtuelles déterministes, quatre scores (dépollution, durée, coût, résidus).
- Classement sans serveur par rejeu sur variantes cachées (`11-classement.md`).
- Inspirations complétées : Terra Nil (voisin thématique à ne pas imiter), Oxygen Not Included (traitements en chaîne), pipelain.
- Exemple de niveau remplacé : `levels/examples/04-join-terrain.yaml`.

### 2026-12-08 — Conception initiale

- Rédaction des documents de conception, des ADR 0001 à 0005 et de `CLAUDE.md`.
- Périmètre étendu à Groovy utile, au HPC (SLURM) et au cloud, avec scores d'optimisation façon Zachtronics.
