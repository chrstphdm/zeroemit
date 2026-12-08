# STATUS — journal d'avancement

À lire en début de session, à compléter en fin de session (entrée la plus récente en haut).

## État actuel

- **Phase** : jalon 0 terminé une fois les PR fusionnées : son critère de passage est atteint (`04-join-terrain` passe la conformité, erreurs de syntaxe situées comme Nextflow).
- **Jalon en cours** : jalon 0. Étape 1 en PR (`chore/monorepo-setup`) ; étape 2 validée dans Codespaces (`chore/devcontainer`, PR empilée sur l'étape 1) ; étape 3 faite (`chore/verify-example-level`) ; étape 4 faite (`feat/levels-package`) ; étape 5 faite (`chore/parser-evaluation`, ADR 0010 accepté) ; étape 6 faite en trois PR empilées : analyseur (`feat/sim-parser`), contrôles après l'analyse (`feat/sim-post-parse-checks`), interpréteur et conformité (`feat/sim-interpreter`).
- **Décidé** : architecture hybride (0001), syntaxe stricte (0002), licences (0004), inspiration sans copie (0005), univers carte en tuiles (0006), nom Zero Emit (0007), classement sans serveur (0008), format de niveau v1 (0009), analyseur ANTLR officiel (0010).
- **En attente** : framework du jeu (ADR 0003), disponibilité GitHub et domaine du nom, mode de soumission au classement.

## Prochaine étape

Jalon 0, dans cet ordre :

1. ~~Monorepo pnpm + TypeScript strict + vitest + GitHub Actions.~~ Fait.
2. ~~Devcontainer (Java, Nextflow épinglé ≥ 26.04, nf-test, Docker, Node, pnpm) et `.nextflow-version`.~~ Fait, validé dans Codespaces : `check.sh` passe en entier, `pnpm test` vert.
3. ~~Vérifier `levels/examples/04-join-terrain.yaml` avec le vrai Nextflow.~~ Fait : lint et sorties conformes, aucune correction de l'exemple.
4. ~~`packages/levels` + `schemas/level.schema.json`.~~ Fait (format v1, ADR 0009 accepté).
5. ~~Évaluer tree-sitter-nextflow, écrire l'ADR « analyseur syntaxique ».~~ Fait : grammaire ANTLR officielle retenue (ADR 0010 accepté).
6. Simulateur minimal et premier cas de conformité, en trois PR :
   - ~~6a. Analyseur : grammaire ANTLR copiée, script de génération, `NOTICE`, corpus `conformance/parser/` en test.~~ Fait (`feat/sim-parser`) : 23 fichiers sur 32 donnent exactement les diagnostics de Nextflow, dont toutes les erreurs de syntaxe.
   - ~~6b. Contrôles postérieurs à l'analyse.~~ Fait (`feat/sim-post-parse-checks`) : AST et contrôles portés de Nextflow, `lintScript` ; corpus étendu à 46 fichiers, tous identiques à `nextflow lint`.
   - ~~6c. Interpréteur minimal et harnais de conformité.~~ Fait (`feat/sim-interpreter`) : 20 cas et `04-join-terrain` identiques au vrai Nextflow, sur 20 graines.

Ensuite : fusion des PR du jalon 0 (par l'utilisateur), puis jalon 1 (`docs/09-roadmap.md`). Questions ouvertes pour le jalon 1 : faire tourner `record-runs.ts` en CI (devcontainer avec Nextflow) pour vérifier que `runs.json` est à jour ; traduire les messages `UnsupportedFeature` (en anglais pour l'instant).

## Journal

### 2026-12-08 — Jalon 0, étape 6c : interpréteur et conformité

- **Fait** : `run(script, { files, seed })` dans `packages/sim` (`src/run.ts`, `src/runtime/`) : valeurs Groovy, fichiers virtuels, réseau de channels avec ordonnanceur à graine, `channel.of`, `channel.fromPath`, `map`, `filter`, `view`, `splitCsv` (`header`, `sep`), `join`, closures, chaînes interpolées, méthodes usuelles de chaînes, listes et maps. Tout le reste est refusé par `UnsupportedFeature`, avec sa position.
- **Conformité** : `conformance/cases/` (20 cas) et `conformance/record-runs.ts`, qui lance le vrai Nextflow 26.10.7 sur chaque cas et sur la solution de chaque niveau en mode navigateur et écrit `conformance/runs.json` (`pnpm conformance:record`, ou un seul cas en argument). `src/conformance.test.ts` rejoue tout dans le simulateur sur 20 graines et vérifie les `checks` du niveau : **`04-join-terrain` passe**. 128 tests au total.
- **Appris** (vérifié contre Nextflow, chaque fois avec un cas) : `map` n'émet pas un résultat `null` et continue ; `join` sur des éléments qui ne sont pas des listes émet la clé seule ; `split` de Java supprime les chaînes vides finales mais garde la première ; `12 / 4` affiche `3` ; une map absente rend `null` pour `m.cle` ; `channel.fromPath` sur un chemin sans glob émet le chemin même si le fichier manque. L'ordre de sortie de deux channels indépendants (`from-path-view`) n'est pas garanti : cas marqué `unordered`.
- **Pièges** : l'AST des chaînes interpolées n'a pas de chaîne vide finale quand le texte se termine par une valeur (commentaire de `nodes.ts` corrigé). `record-runs.ts` lit `packages/levels/dist` : lancer `pnpm build` d'abord (le script `conformance:record` le fait). Sur le Mac : `JAVA_HOME=/opt/homebrew/opt/openjdk@21 PATH=/opt/homebrew/opt/openjdk@21/bin:$PATH NEXTFLOW=$HOME/.local/bin/nextflow`.
- **Limites** : messages d'erreur d'exécution proches de ceux de Groovy, mais pas encore comparés à ceux de Nextflow (la conformité ne compare que les sorties des cas qui réussissent) ; `run` est synchrone.

### 2026-12-08 — Jalon 0, étape 6b : contrôles après l'analyse

- **Fait** : `src/ast/` (AST calqué sur celui de Nextflow, constructeur porté de `ScriptAstBuilder`), `src/check/scope.ts` (porté de `VariableScopeVisitor`, `VariableScopeChecker`, de la passe des variables non résolues et de `CallArityVisitor`), `src/check/dsl.generated.ts` (noms prédéfinis extraits des interfaces Java de Nextflow par `scripts/extract-dsl.ts`), `lintScript` (diagnostics dans la forme et l'ordre de `nextflow lint`). La ré-analyse des déclarations invalides passe dans le constructeur, comme dans Nextflow.
- **Corpus** : 14 nouveaux fichiers (un par famille de contrôles portés, plus `valid/09-names-ok.nf` rempli de pièges à fausses alertes), enregistrés avec le vrai Nextflow 26.10.7 : 46 fichiers, 74 diagnostics, tous reproduits. `PENDING` est vide. Un test vérifie que `lintScript` ne plante sur aucune troncature des fichiers du corpus.
- **Limites connues** (documentées dans `04-simulateur.md`, aucune ne produit de fausse alerte) : noms inconnus en majuscule non signalés (Nextflow les cherche dans les classes du JDK), modules inclus non lus, scripts typés hors sous-ensemble.
- **Appris** : Nextflow ne vérifie le nombre d'arguments des appels de process et de workflow que s'il n'y a aucune autre erreur ; un process a autant de paramètres que d'instructions dans `input:` (y compris `each` et `env`). Un nom passé à un qualificatif inconnu (`value(tile)`) n'est pas déclaré, d'où une seconde erreur « `tile` is not defined ».
- **Pièges** : sur le Mac, `java` n'est pas sur le PATH : lancer `record.sh` avec `JAVA_HOME=/opt/homebrew/opt/openjdk@21 PATH=/opt/homebrew/opt/openjdk@21/bin:$PATH NEXTFLOW=$HOME/.local/bin/nextflow`.

### 2026-12-08 — Jalon 0, étape 6a : l'analyseur dans `packages/sim`

- **Fait** : ADR 0010 accepté. Grammaire de Nextflow v26.10.7 copiée sans modification dans `packages/sim/grammar/` ; `scripts/generate-parser.ts` (TypeScript exécuté directement par Node 24) réécrit les actions Java, lance `antlr-ng` et écrit `src/parser/generated/` (versionné, marqué généré dans `.gitattributes`, vérifié à jour par la CI). `parseScript` porte `DescriptiveErrorStrategy`, l'analyse SLL puis LL et la ré-analyse des déclarations invalides. `NOTICE` à la racine. Poids du paquet : ≈ 91 Ko gzip.
- **Résultat** : le corpus `conformance/parser/` devient un test ; 23 fichiers sur 32 identiques à `nextflow lint` ; les 9 autres (contrôles postérieurs à l'analyse) sont dans `PENDING_CHECKS`, avec un test `it.fails` qui oblige à les retirer de la liste dès qu'ils passent.
- **Appris** : après une ré-analyse en échec (`process` au corps invalide), Nextflow continue et signale aussi les erreurs suivantes (i13 : `TREAT` non défini) : l'arbre est donc conservé. `antlr4ng` 3 n'a plus le champ `exception` des contextes (inutile ici).
- **Pièges** : une apostrophe dans le code TypeScript injecté dans l'en-tête de la grammaire casse le découpage des actions (elle est lue comme un littéral Java) ; `antlr-ng` importe déjà `Token`, ne pas le réimporter.

### 2026-12-08 — Jalon 0, étape 5 : choix de l'analyseur syntaxique

- Corpus `conformance/parser/` : 9 fichiers valides (sous-ensemble du simulateur, dont process, sous-workflow, `output`), 22 invalides ; diagnostics attendus enregistrés avec le vrai `nextflow lint` 26.10.7 (`record.sh` → `expected.json`).
- Évalué : **A** tree-sitter-nextflow v0.4.1 en WASM ; **B** grammaire ANTLR officielle → TypeScript (`antlr-ng` + `antlr4ng`) avec portage du code Java et de `DescriptiveErrorStrategy`. Résultats (détail dans l'ADR 0010) : erreurs de syntaxe à la colonne exacte 4/10 pour A, **10/10 avec le même message pour B** ; ≈ 160 Ko gzip pour A, ≈ 91 Ko pour B ; première analyse jusqu'à 300 ms pour B.
- **B retenu** (ADR 0010, proposé).
- **Appris** : la grammaire stricte accepte `for`, `while`, `import`, `class` et les instructions au premier niveau ; c'est l'étape suivante de Nextflow (`ScriptAstBuilder`) qui les refuse, avec ses propres messages. Le simulateur devra porter ces contrôles.
- **Pièges** : `antlr-ng` compte les accolades dans les actions, y compris dans une expression régulière (`/[a-zA-Z_{]/` casse la grammaire) ; sans arrêt à la première erreur, le lexer prend de l'avance et finit par planter sur un `popMode` à pile vide ; le vrai Nextflow lui-même ne signale rien sur `}` seul (lint) et accepte `workflow }`.
- Prototypes (scripts de portage et d'évaluation) dans un dossier temporaire, hors dépôt : à réécrire proprement à l'étape 6. Le CLI tree-sitter a laissé wasi-sdk (≈ 100 Mo) dans `~/.cache/tree-sitter/` sur le poste.

### 2026-12-08 — Jalon 0, étape 4 : `packages/levels` et schéma figé

- Format de niveau **version 1** (ADR 0009, accepté) : champs spécifiés figés ; `variants`, `leaderboard`, `stations`, `executor`, `scores`, `tests`, `environment`, `map.generator` et les vérifications `published`, `map`, `score`, `tasks`, `budget` sont **réservés** (refusés avec un message clair) ; tout champ inconnu est refusé ; clés YAML en double refusées.
- `@zeroemit/levels` : schéma TypeBox (`schema.ts`) → types et `schemas/level.schema.json` généré (`pnpm schema:write`) ; `parseLevel` (YAML → niveau, erreurs avec ligne, colonne et chemin JSON) ; `levelFiles` (fichiers du dossier de lancement) ; `@zeroemit/levels/node` pour lire et écrire sur disque. Cœur sans Node ni DOM (vérifié par un test).
- Règles hors schéma : tuiles uniques, zone = première lettre de la tuile, chemins relatifs sûrs, pas de recouvrement avec les fichiers générés.
- Tuiles écrites en JSON indenté (2 espaces, ordre de clés fixe). Vérifié de bout en bout : fichiers écrits par le paquet + vrai Nextflow 26.10.7 → les trois lignes attendues.
- Tests : 37, dont validation de tous les YAML de `levels/`, schéma à jour et accepté par ajv (2020-12).
- Devcontainer : l'extension YAML valide `levels/**/*.yaml` avec le schéma.
- **Pièges** : TypeBox ne garde que 8 erreurs par défaut (`maxErrors`, réglage global) : relevé le temps de l'appel puis restauré ; les erreurs d'union sont réduites à la branche qui correspond (par exemple la vérification `view`), sinon un seul message.

### 2026-12-08 — Jalon 0, étape 3 : l'exemple face au vrai Nextflow

- Vérifié en local (macOS, Java 21 Temurin d'Homebrew, Nextflow 26.10.7 `-dist`), après écriture des tuiles dans `map/tiles/<tile>.json` et de `map/terrain.csv` à partir du YAML (script jetable, hors dépôt ; `packages/levels` le remplacera à l'étape 4).
- `nextflow lint` : aucune erreur sur `starter` et `solution` ; 2 avertissements « Variable was declared but not used » sur `starter` (normal, le code est à compléter). Règle écrite dans `07-format-niveau.md` et `CLAUDE.md` : aucune erreur ; aucun avertissement sauf ceux du code inachevé dans un code de départ.
- `nextflow run` de la solution : les trois lignes attendues, une fois les chemins normalisés. Le code de départ tourne et n'affiche rien (il échoue donc bien la vérification `view`).
- **Pièges**, consignés dans `07-format-niveau.md` :
  - le vrai Nextflow affiche des chemins absolus **réels** (`/private/tmp/…` même lancé depuis `/tmp/…`) : la normalisation doit résoudre les liens symboliques ;
  - l'ordre de sortie de `join` change d'un lancement à l'autre : `unordered: true` est nécessaire ;
  - **mode agent** : avec `CLAUDECODE` ou `AGENT` dans l'environnement, Nextflow change de format de sortie, et en 26.10.7 les lignes de `view` y sont collées sans retour à la ligne : ce format vise un agent, pas une comparaison ligne à ligne. Toute exécution dont on lit la sortie fixe `NXF_AGENT_MODE=false`.
  - `-q` est une option globale : `nextflow -q run …`, pas `nextflow run … -q`.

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
