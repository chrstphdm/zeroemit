# 06 — Curriculum : actes et niveaux

Dix actes, environ 50 niveaux. Les titres ci-dessous sont **techniques et provisoires** : ils seront renommés quand l'univers sera choisi. Les nombres de niveaux sont des cibles.

Trois types de niveaux, repérés par une lettre :

- **A — apprendre** : un concept nouveau, un objectif simple ;
- **R — répare** : un code ou une exécution cassés à diagnostiquer (inspiration SadServers) ;
- **O — optimise** : réussir, puis améliorer un score (durée, heures CPU, coût) ; histogramme façon Zachtronics.

## Acte 1 — Groovy utile (navigateur, ~6 niveaux)

Objectif : lire et écrire les expressions qu'on trouve dans tout pipeline, en syntaxe stricte.

1. **A** Variables et chaînes : `def`, interpolation `"${id}_R1.fastq"`.
2. **A** Listes et maps : construire une meta map `[id: 'S1', condition: 'A']`, y accéder.
3. **A** Closures : `{ x -> x * 2 }`, paramètres explicites, pourquoi pas `it`.
4. **A** Transformer des collections : `collect`, `findAll`, `find`, `groupBy`.
5. **A** Décider : if/else, `?:`, `?.`, et pourquoi il n'y a ni `for` ni `while`.
6. **R** Un script qui ne passe pas en syntaxe stricte : le corriger (`switch`, `x++`, `it`).

## Acte 2 — Les channels (navigateur, ~5 niveaux)

1. **A** Premier `channel.of(...).view()`.
2. **A** Valeur ou file d'attente : `channel.value` contre `channel.of`.
3. **A** Lire des fichiers : `channel.fromPath` avec un glob.
4. **A** Apparier R1 et R2 : `channel.fromFilePairs`.
5. **A** L'ordre n'est pas garanti : constater que deux lancements donnent deux ordres.

## Acte 3 — Les opérateurs (navigateur, ~7 niveaux)

1. **A** `map` et `filter`.
2. **A** Lire une samplesheet : `splitCsv(header: true)` puis meta map.
3. **A** Aplatir et rassembler : `flatten`, `collect`, `toList`.
4. **A** Trier les échantillons : `branch`.
5. **A** Réunir les paires : `join` (et `remainder`).
6. **A** Regrouper par condition : `groupTuple`.
7. **A** Toutes les combinaisons : `combine` (échantillons × bases de référence).

## Acte 4 — Les process (navigateur, ~6 niveaux)

1. **A** Premier process : `input: val`, `script:`, `output: stdout`.
2. **A** Fichiers en entrée et en sortie : `path`, glob de sortie.
3. **A** Le motif `tuple val(meta), path(reads)`.
4. **A** Sorties nommées (`emit`) et brancher deux process.
5. **R** Une tâche échoue : lire `.command.sh` et `.command.err` dans `work/` pour trouver le bug.
6. **A** Le parallélisme implicite : une tâche par élément ; `maxForks` pour le limiter.

## Acte 5 — Les pipelines (navigateur, ~5 niveaux)

1. **A** Enchaîner trois process dans un workflow.
2. **A** Paramètres : `params`, valeurs par défaut, `--param` en ligne de commande.
3. **A** Modules : déplacer un process dans `modules/` et l'inclure.
4. **A** Sous-workflow : `take` / `main` / `emit`.
5. **A** Publier les résultats (bloc `output` ou `publishDir` selon la version épinglée).

## Acte 6 — Le vrai Nextflow (local, ~5 niveaux)

1. **A** Premier `nextflow run` dans le devcontainer ; lire la console réelle.
2. **A** Explorer `work/` pour de vrai ; `nextflow log`.
3. **A** `-resume` : modifier un process et observer ce qui est relancé.
4. **A** Configuration : `nextflow.config`, sélecteurs `withName` / `withLabel`, profils.
5. **R** `nextflow lint` signale des erreurs : les corriger.

## Acte 7 — Conteneurs et tests (local, ~5 niveaux)

1. **A** Directive `container` et profil docker : même résultat sur toutes les machines.
2. **R** Un outil manque sur la machine : le conteneur règle le problème.
3. **A** Premier test nf-test d'un process.
4. **A** Test de workflow et snapshot.
5. **R** Un snapshot ne correspond plus : comprendre pourquoi, puis le mettre à jour sciemment.

## Acte 8 — Le cluster HPC (navigateur simulé + bonus local réel, ~6 niveaux)

1. **A** Passer à l'exécuteur `slurm` par un profil, sans toucher au pipeline.
2. **A** Demander les bonnes ressources : `cpus`, `memory`, `time`, `queue`.
3. **R** Tâche tuée par manque de mémoire : diagnostiquer, puis `memory { 4.GB * task.attempt }` et `errorStrategy 'retry'`.
4. **O** Trop de petites tâches saturent la file : `queueSize`, `submitRateLimit`, regrouper le travail ; meilleur score de durée.
5. **O** Réserver juste ce qu'il faut : minimiser les heures CPU sans faire échouer de tâches.
6. **A** (bonus, local réel) Lancer le pipeline sur le cluster SLURM en conteneurs.

## Acte 9 — Le cloud (navigateur simulé, ~6 niveaux)

1. **A** Passer à un exécuteur batch cloud : `workDir` sur stockage objet, conteneur obligatoire.
2. **R** Le pipeline échoue faute de conteneur : comprendre pourquoi le cloud l'exige.
3. **A** Instances spot : moins chères, mais interrompues ; configurer les relances.
4. **O** Tenir un budget : choisir ressources et type d'instance pour passer sous le budget.
5. **O** Les transferts coûtent : réduire ce qui transite par le stockage objet.
6. **O** Compromis temps / coût : deux histogrammes, deux solutions différentes.

## Acte 10 — Le pipeline final (local, ~3 niveaux)

1. **A** Construire de bout en bout un petit pipeline de contrôle qualité à partir d'une samplesheet : modules, sous-workflow, conteneurs, tests.
2. **A** Le lancer avec trois profils : local, slurm (simulé ou cluster en conteneurs), cloud (configuration validée, exécution simulée).
3. **R** Un dernier incident en production à résoudre ; dénouement de l'histoire.

## Défi bonus — écrire un niveau

Écrire un niveau au format YAML, qui passe le schéma, `nextflow lint` et la conformité. Meilleure preuve de compréhension, et moteur de contributions.

## Packs externes

Un pack ajoute des actes en mode local, dans un dépôt séparé chargé par `--pack`. Exemple prévu : un pack privé qui enseigne le template de pipeline d'une équipe (arborescence, conventions de modules et de meta map, profils de l'infrastructure, style des tests, intégration continue). Aucun contenu de pack ne vit dans ce dépôt.
