# 04 — Le simulateur (`packages/sim`)

Le simulateur exécute dans le navigateur (et dans Node) un sous-ensemble de la syntaxe stricte de Nextflow, sans JVM ni serveur. C'est la pièce la plus risquée du projet ; le jalon 0 sert à valider sa faisabilité.

## Principes

1. **Sous-ensemble strict, erreurs explicites.** On ne vise pas tout Nextflow. Toute construction hors sous-ensemble lève `UnsupportedFeature` avec un message : « non pris en charge par le simulateur, ce niveau se joue en mode local ».
2. **Fidélité vérifiée.** Chaque sémantique implémentée est couverte par un cas de conformité contre le vrai Nextflow (voir `03-architecture.md`).
3. **Reproductible.** Tout hasard passe par un générateur à graine ; la graine est affichée dans la console.
4. **Sans DOM.** Le paquet ne dépend que de lui-même (et de l'analyseur syntaxique). Le jeu et la CLI le consomment.

## Analyse syntaxique

- Point de départ : [tree-sitter-nextflow](https://github.com/nextflow-io/tree-sitter-nextflow), grammaire publiée par nextflow-io qui cible la syntaxe stricte (parser v2), exécutée via `web-tree-sitter` (WebAssembly).
- À évaluer au jalon 0 : couverture des constructions utiles, qualité des positions d'erreur, taille du fichier WASM.
- Repli : un parser écrit à la main (descente récursive) limité au sous-ensemble. Décision consignée dans un ADR.
- Références : [Syntax](https://nextflow.io/docs/edge/reference/syntax.html), [Semantics](https://docs.seqera.io/nextflow/reference/semantics), [Strict syntax](https://docs.seqera.io/nextflow/strict-syntax).

## Sous-ensemble du langage

### Groovy utile (acte 1)

- `def` (avec annotation de type optionnelle `def a: Integer = 1`, ignorée ou vérifiée simplement) ;
- nombres, booléens, `null`, chaînes simples, doubles (interpolées `"${x}"`), multilignes ;
- listes `[1, 2]`, maps `[id: 'S1', cond: 'A']`, accès `m.id`, `m['id']`, `l[0]`, `l[-1]` ;
- opérateurs arithmétiques, comparaisons, `&&`, `||`, `!`, `?.`, `?:`, `in`, `as`, `+=`, `-=` ;
- `if` / `else if` / `else`, `return` ;
- closures à paramètres explicites `{ a, b -> ... }`, déstructuration de tuple dans les paramètres ;
- méthodes usuelles : chaînes (`size`, `toUpperCase`, `toLowerCase`, `split`, `tokenize`, `replace`, `startsWith`, `endsWith`, `contains`, `trim`, `toInteger`), listes (`each`, `collect`, `findAll`, `find`, `any`, `every`, `inject`, `sum`, `max`, `min`, `sort`, `unique`, `groupBy`, `size`, `first`, `last`, `join`), maps (`each`, `collect`, `findAll`, `keySet`, `values`, `containsKey`, `subMap`, `plus`) ;
- fonctions de premier niveau `def f(x) { ... }` ;
- `println`.

Refusé (comme en syntaxe stricte, avec un message pédagogique) : `for`, `while`, `switch`, classes, `import`, `x++`, affectation dans une expression, `it` implicite (accepté avec un avertissement de dépréciation, comme Nextflow).

### Nextflow (actes 2 à 5)

- fabriques : `channel.of`, `channel.value`, `channel.empty`, `channel.fromPath` (glob sur le système de fichiers virtuel), `channel.fromFilePairs`, `channel.fromList` ;
- opérateurs : `view`, `map`, `filter`, `flatten`, `flatMap`, `collect`, `toList`, `toSortedList`, `count`, `unique`, `first`, `last`, `take`, `splitCsv` (`header`, `sep`), `splitText`, `branch`, `multiMap`, `groupTuple` (`by`, `size`), `join` (`remainder`, `failOnMismatch`), `combine` (`by`), `mix`, `concat`, `ifEmpty`, `set` ;
- process : `input:` (`val`, `path`, `tuple`), `output:` (`val`, `path` avec glob, `tuple`, `stdout`, `emit:`, `optional: true`), `script:` interpolé, directives `tag`, `cpus`, `memory`, `time`, `container`, `errorStrategy`, `maxRetries`, `maxForks`, `publishDir`, `label`, `queue`, `clusterOptions`, `accelerator` (selon l'acte), valeurs dynamiques en closure (`memory { 2.GB * task.attempt }`) ;
- unités `MemoryUnit` (`2.GB`) et `Duration` (`1.h`) ;
- `workflow` nommés et workflow d'entrée, `take:` / `main:` / `emit:`, `include { X } from './modules/x.nf'`, `params` (et bloc `params { }` typé si la version épinglée le supporte), bloc `output` si la version épinglée le supporte ;
- configuration (actes 8 et 9) : sous-ensemble de `nextflow.config` — `process { }` avec sélecteurs `withName:` et `withLabel:`, `executor { }`, `profiles { }`, `params { }`, `docker.enabled`, `workDir`.

## Modèle d'exécution

- **Channels** : files asynchrones ; un channel de valeur se lit à volonté ; un channel de file se fourche implicitement quand il est utilisé plusieurs fois (comme en DSL2).
- **Tâches** : une tâche par jeu d'entrées ; elles s'exécutent en parallèle dans la limite de l'exécuteur ; **l'ordre de fin est tiré au hasard (graine)**. Certains niveaux exigent un code qui ne dépend pas de cet ordre.
- **Dossier de travail simulé** : `work/<2 hex>/<hash>` par tâche, avec `.command.sh`, `.command.out`, `.command.err`, `.exitcode`, et les fichiers d'entrée liés. Navigable dans l'interface.
- **Cache** : clé calculée sur le script résolu, les entrées (contenu des fichiers virtuels) et les directives qui comptent ; `-resume` réutilise les tâches dont la clé est identique, et la console affiche `cached`.
- **Console** : reprend la forme de la sortie de `nextflow run` (en-tête, une ligne par process avec compteurs, statut final, erreurs avec le chemin du dossier de travail).

## Outils virtuels et mini-shell

Un process lance normalement de vrais outils. Dans le simulateur :

- chaque niveau liste les outils disponibles (`tools:` dans le YAML) ;
- chaque outil est une fonction TypeScript qui lit et écrit dans le système de fichiers virtuel de la tâche, et déclare sa durée et sa mémoire simulées en fonction de la taille des entrées ;
- un mini-shell interprète le script : variables, `$( )` minimal, tubes `|`, redirections `>`, `>>`, `2>`, `&&`, `;`, codes de sortie ; une commande inconnue renvoie le code 127 ;
- bibliothèque de départ : `echo`, `cat`, `head`, `tail`, `wc`, `sort`, `uniq`, `cut`, `grep` (motif simple), `gzip`/`zcat` (simulés), `mkdir`, `cp`, `mv`, `touch` ; outils jouets bio : `fq-stats` (compte lectures et bases), `fq-trim` (rognage simple), `toy-assembler`, `toy-classifier`. Les outils jouets portent des noms inventés pour ne pas laisser croire qu'ils imitent fidèlement de vrais logiciels.

Pour la conformité, chaque outil virtuel a un équivalent en script shell ou Python dans `conformance/tools/`, utilisé avec le vrai Nextflow.

## Ordonnanceur simulé (actes 8 et 9)

Un simulateur à événements discrets, piloté par le temps simulé (pas par l'horloge réelle ; la visualisation peut accélérer).

### Exécuteur local

- ressources du « poste » définies par le niveau (ex. 4 CPU, 8 Go) ;
- les tâches attendent qu'il y ait assez de CPU et de mémoire.

### SLURM simulé

- **cluster** décrit par le niveau : partitions (nom, nœuds, CPU et mémoire par nœud, durée maximale), file d'attente partagée avec d'autres utilisateurs fictifs (charge de fond paramétrable) ;
- soumission : la tâche demande `cpus`, `memory`, `time`, `queue` ; refus immédiat si la demande dépasse la partition ;
- attente en file selon la charge et la taille de la demande (modèle simple et documenté : les petites demandes passent plus vite) ;
- **échecs pédagogiques** : une tâche qui consomme plus de mémoire que demandée est tuée (code de sortie et message réalistes, à valider contre la doc SLURM et Nextflow) ; une tâche qui dépasse `time` est tuée ;
- directives et options prises en compte : `queue`, `clusterOptions` (sous-ensemble), `executor.queueSize`, `executor.submitRateLimit`, `maxForks`, `errorStrategy 'retry'`, `maxRetries`, ressources dynamiques avec `task.attempt`, `array` si la version épinglée le supporte ;
- système de fichiers partagé simulé, option `scratch` (copie locale au nœud, plus rapide).

### Cloud batch simulé

- catalogue d'instances fictives (CPU, mémoire, prix horaire à la demande, prix spot) ;
- le `workDir` est sur un stockage objet simulé : chaque entrée et chaque sortie coûte un temps de transfert et un coût de stockage et de sortie ;
- conteneur obligatoire (sinon erreur, comme dans la réalité) ;
- **instances spot** : interruptions tirées au hasard (graine) selon un taux défini par le niveau ; la tâche échoue et doit être relancée (`errorStrategy`, `maxRetries`) ;
- budget du niveau : dépasser le budget fait échouer le niveau, même si les sorties sont justes.

## Scores (mécanique façon Zachtronics)

Après une réussite, le jeu affiche :

| Score | Défini comme |
| --- | --- |
| Durée | temps simulé du premier lancement à la fin |
| Heures CPU | somme des CPU réservés × durée de chaque tâche (y compris les échecs) |
| Coût | actes cloud : instances + stockage + transferts |
| Tâches | nombre de tâches lancées, échecs compris |

Chaque score est placé sur un histogramme construit à partir de solutions de référence fournies avec le niveau (pas de serveur, pas de classement en ligne en v1). Le joueur peut rejouer pour optimiser un axe ; les meilleurs scores sont gardés localement.

## API (esquisse)

```ts
// packages/sim/src/index.ts — esquisse, à affiner au jalon 0
export interface RunOptions {
  files: Record<string, string>;          // système de fichiers virtuel initial
  tools: ToolRegistry;                    // outils virtuels autorisés
  executor?: ExecutorModel;               // local par défaut ; slurm ; cloud
  config?: string;                        // contenu de nextflow.config
  profile?: string[];
  params?: Record<string, unknown>;
  seed: number;
  resumeFrom?: CacheSnapshot;
}

export interface RunResult {
  status: 'success' | 'error';
  console: ConsoleLine[];                 // sortie façon `nextflow run`
  viewLines: string[];                    // sorties de view(), chemins normalisés
  published: Record<string, string>;      // fichiers publiés
  tasks: TaskRecord[];                    // une entrée par tâche, avec son dossier work/ simulé
  dag: DagModel;                          // pour la visualisation
  metrics: { wallTime: number; cpuHours: number; cost?: number; taskCount: number };
  cache: CacheSnapshot;
  error?: NfError;                        // erreur façon Nextflow + explication pédagogique
}

export function run(script: string, opts: RunOptions): Promise<RunResult>;
export function lint(script: string): Diagnostic[];
```

## Tests

- unitaires (vitest) par opérateur, par construction Groovy, par outil virtuel, par modèle d'exécuteur ;
- conformité : `conformance/cases/<nom>/` contient un script, des fichiers, la sortie attendue ; le même cas est lancé dans le simulateur et dans le vrai Nextflow ;
- tests de propriétés sur l'ordre : un résultat déclaré « non ordonné » doit être identique, au tri près, pour 20 graines différentes.
