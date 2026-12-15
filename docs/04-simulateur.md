# 04 — Le simulateur (`packages/sim`)

Le simulateur exécute dans le navigateur (et dans Node) un sous-ensemble de la syntaxe stricte de Nextflow, sans JVM ni serveur. C'est la pièce la plus risquée du projet ; le jalon 0 sert à valider sa faisabilité.

## Principes

1. **Tout ce qu'un débutant peut écrire, vérifié** (ADR 0027). Le but est d'accepter ce qu'on trouve dans la documentation officielle en syntaxe stricte, sans attendre qu'un niveau en ait besoin. Tant qu'une construction n'est pas vérifiée par la conformité, elle lève `UnsupportedFeature`, avec un message qui dit ce qui manque et propose un chemin (la construction enseignée, ou le mode local).
2. **Fidélité vérifiée.** Chaque sémantique implémentée est couverte par un cas de conformité contre le vrai Nextflow (voir `03-architecture.md`).
3. **Reproductible.** Tout hasard passe par un générateur à graine ; la graine est affichée dans la console.
4. **Sans DOM.** Le paquet ne dépend que de lui-même (et de l'analyseur syntaxique). Le jeu et la CLI le consomment.

## Analyse syntaxique

- Décidé (ADR 0010) : la **grammaire ANTLR officielle** de Nextflow (`ScriptLexer.g4`, `ScriptParser.g4`), au tag de la version épinglée, compilée en TypeScript par `antlr-ng` et exécutée par `antlr4ng`. Le code Java de la grammaire et la stratégie d'erreur de Nextflow (`DescriptiveErrorStrategy`, analyse SLL puis LL) sont portés : positions et messages des erreurs de syntaxe identiques au vrai Nextflow.
- Les règles que Nextflow vérifie après l'analyse (boucles `for`/`while`, `import`, instructions mêlées aux déclarations, variables non définies, dépréciations) sont des contrôles du simulateur sur l'arbre, avec les messages de Nextflow.
- Corpus de conformance : `conformance/parser/` (diagnostics attendus enregistrés avec le vrai `nextflow lint`).
- En place : `packages/sim/grammar/` (copie inchangée des `.g4`), `scripts/generate-parser.ts` (réécrit le Java de la grammaire en TypeScript, lance `antlr-ng`, écrit `src/parser/generated/`, versionné ; la CI vérifie qu'il est à jour), `src/parser/parse.ts` (`parseScript` : arbre et diagnostics au format de `nextflow lint`). Les fichiers du corpus qui attendent des contrôles postérieurs à l'analyse sont listés dans `PENDING_CHECKS` (`parse.test.ts`) ; la liste doit se vider.
- La ré-analyse d'une instruction en déclaration (`process foo { … }` au corps invalide) se déclenche, comme dans Nextflow, quand l'instruction est un appel de méthode nommé `process`, `workflow`, `agent` ou `output`.

### Contrôles après l'analyse (`lintScript`)

`lintScript(text)` rend l'AST et les diagnostics, dans la forme et l'ordre de `nextflow lint` (erreurs triées par position, puis avertissements). Chaîne, portée de Nextflow 26.10.7 :

1. `src/ast/build.ts` construit l'AST (`src/ast/nodes.ts`, calqué sur l'AST Groovy de Nextflow, mêmes positions) et signale ce que signale `ScriptAstBuilder` : `import`, mots-clés Groovy (`for`, `while`, `switch`, `class`…), `_`, instructions mêlées aux déclarations, sections de process et de workflow, séquences d'échappement, cibles d'affectation invalides, arguments nommés en double, sections `when:` et `shell:` dépréciées.
2. `src/check/scope.ts` vérifie les noms comme `VariableScopeVisitor` : variable ou fonction non définie, déclaration en double, variable ou paramètre inutilisé, `it` implicite, `Channel`, affectation sans `def`, appel de process hors workflow ou dans une closure, `return` dans un workflow, directives et qualificatifs inconnus, puis le nombre d'arguments des appels de process et de workflow (seulement s'il n'y a pas d'autre erreur, comme Nextflow).
3. Les noms prédéfinis (`channel`, `println`, `file`, directives, qualificatifs, opérateurs…) viennent de `src/check/dsl.generated.ts`, extrait des interfaces Java de Nextflow par `scripts/extract-dsl.ts`.

Le corpus `conformance/parser/` (46 fichiers) passe en entier. Limites connues, toutes sans fausse alerte :

- **Noms de classes** : Nextflow essaie tout nom inconnu comme classe des paquets Java et Groovy par défaut. Le simulateur ne signale donc pas un nom inconnu qui commence par une majuscule, ni la tête d'un nom pointé qui en contient une (`java.util.UUID`). Il ne vérifie pas non plus les annotations de type.
- **`include`** : le module inclus n'est pas lu ; les noms inclus sont tenus pour définis, sans vérifier qu'ils existent dans le module, ni leur nombre de paramètres.
- **Scripts typés** (`nextflow.enable.types`), `record`, `enum`, `agent` : hors sous-ensemble ; leurs noms sont connus, leur contenu n'est pas vérifié. L'interpréteur les refusera.
- Les avertissements « paranoïaques » de Nextflow ne sont pas reproduits : `nextflow lint` ne les affiche pas.
- Références : [Syntax](https://nextflow.io/docs/edge/reference/syntax.html), [Semantics](https://docs.seqera.io/nextflow/reference/semantics), [Strict syntax](https://docs.seqera.io/nextflow/strict-syntax).

### Exécution (`run`)

`run(script, { files, seed })` vérifie le script comme `lintScript` (il ne tourne pas s'il y a une erreur), exécute le corps du workflow d'entrée, ce qui câble le réseau de channels, puis fait tourner ce réseau. Rend la sortie standard (`println` et `view`), les lignes de `view` à part, les diagnostics et l'erreur éventuelle (`unsupported` ou `script`, avec sa position). Code dans `src/runtime/` :

- `values.ts` : valeurs Groovy (chaîne, entier, booléen, `null`, liste, map ordonnée, chemin, closure), avec le `toString`, la vérité et l'égalité de Groovy ;
- `vfs.ts` : fichiers virtuels sous le dossier de lancement `/launch`, préfixe retiré des sorties comme dans `07-format-niveau.md` ; glob `*`, `?` et `{a,b}` (sans imbrication) sur un niveau, fichiers cachés exclus ; `[…]` et `**` refusés ; chemin sans glob rendu même s'il n'existe pas ;
- `dataflow.ts` : channels de file et opérateurs ; à chaque pas, l'ordonnanceur tire (générateur à graine) un lien qui a un message en attente ; l'ordre est gardé dans un lien, pas entre liens, comme entre les fils du vrai Nextflow ;
- `params` et workflows nommés : le bloc `params { }` typé (`Integer`, `String`, `Boolean`, avec `?` pour une valeur facultative ; un paramètre sans valeur est une erreur, sauf un booléen qui vaut `false`) et le `params.x = valeur` hérité, dans l'ordre ; lecture de `params.x` partout, y compris dans un workflow nommé ou une closure ; `params` seul est une map. Workflows nommés avec `take:`, `main:`, `emit:` (nom, affectation ou expression seule), appelés depuis le workflow d'entrée ou un autre ; un appel rend les sorties, qui se lisent `r.nom` ou `w.out.nom` (le dernier appel fait par le workflow qui s'exécute : un workflow ne voit que ses propres appels, et l'erreur réelle apparaît sinon ; cas `workflow-out-scope`) ; une seule sortie s'utilise comme un channel (`w(x).view()`, `w.out.mix(y)`). Pas de surcharge de `params` depuis la ligne de commande : ce n'est pas vérifiable par le harnais de conformité. `include` reste refusé : un niveau est un seul fichier, le message dit d'y écrire le workflow. Les directives et qualificateurs de process attendent un exécuteur simulé (famille 10). Cas `params-block`, `params-legacy`, `workflow-named`, `workflow-nested`, `workflow-out` ;
- `operators.ts` : `channel.of`, `channel.fromPath`, `channel.fromList` (un élément par entrée de la liste, quand `channel.of(liste)` émet la liste entière), `channel.fromFilePairs` (options par défaut : paires de deux fichiers, triés par nom, clé donnée par `readPrefix`, fichier sans partenaire écarté ; plus de deux fichiers pour une clé refusé), `mix` (l'ordre de chaque source est gardé, pas leur entrelacement), `map` (un résultat `null` n'est pas émis), `filter`, `view` (avec ou sans closure), `splitCsv` (`header: true`, `sep`), `join` (sans options ; éléments sans correspondance abandonnés), `branch` (closure à étiquettes réécrite comme le fait l'analyseur strict, `OpCriteriaVisitor` : instructions avant la première étiquette, première condition vraie, valeur = dernière expression du bloc ou les paramètres ; `return` refusé ; sortie inconnue avec le message réel), `groupTuple` (sans options : clé en position 0, groupes émis à la fin dans l'ordre d'apparition de leur clé), `combine` (sans options, avec un channel : chaque élément s'apparie à tout ce qui est déjà arrivé de l'autre côté, listes dépliées), `collect` (sans closure : déplie les listes d'un niveau, rien pour un channel vide) et `toList` (`[]` pour un channel vide), chacun porté de sa source Nextflow 26.10.7. `collect` et `groupTuple` rangent leurs valeurs dans un **sac** (`ArrayBag` de Nextflow, `Bag` ici) : une liste en tout point, sauf que `view` affiche un sac de premier niveau à la manière d'`inspect`, chaînes entre apostrophes (`['A01', 'A02']`), alors que `"${sac}"`, `println` et un sac dans une liste l'affichent sans (cas `collect-display`) ;
- `interpreter.ts` : évaluation de l'AST ; méthodes Groovy prises en charge : chaînes (`size`, `toUpperCase`, `toLowerCase`, `trim`, `startsWith`, `endsWith`, `replace`, `toInteger`, `split` sans caractère d'expression régulière), listes (`size`, `isEmpty`, `first`, `last`, `contains`, `indexOf`, `join`, `toList`, `collect`, `findAll`, `find`, `each`, `sum` sur des entiers, `[]` donnant `null`, `groupBy`), maps (`size`, `keySet`, `values`, `containsKey`, `each` avec une closure à deux paramètres). `map + map` (une nouvelle map, la droite l'emporte). Lecture d'un relevé (ADR 0019, acte 3) : `new groovy.json.JsonSlurper().parseText(texte)`, seul `new` accepté, qui rend maps et listes dans l'ordre du texte (nombres décimaux et clés numériques refusés), la propriété `text` d'un fichier, et la fonction `file(chemin)` (sans motif glob). Opérateur `in`, qui est le `isCase` de Groovy : appartenance pour une liste, **vérité de la valeur** pour une map (`'k' in [k: 0]` vaut `false`). Fonctions de premier niveau `def f(x) { … }`, sans type ni valeur par défaut. Elles ne voient que leurs paramètres et les autres fonctions, et rendent leur dernière expression.

Tout le reste lève `UnsupportedFeature` (« … is not supported by the simulator: play this level in local mode ») : process (hors du sous-ensemble de l'acte 4.1), `include`, décimaux, division non entière, intervalles, `as`, `new`, `try`, `assert`, autres opérateurs et options. Le message est en anglais pour l'instant ; le jeu le traduira.

Conformité : `conformance/cases/<nom>/` (un `main.nf` et ses fichiers), enregistrés avec le vrai Nextflow par `conformance/record-runs.ts` dans `conformance/runs.json`, avec la solution de chaque niveau en mode navigateur. `src/conformance.test.ts` rejoue chaque cas sur 20 graines et vérifie aussi les `checks` des niveaux (`view`, `uses_operator`, `exit`). Les comportements tirés des sources plutôt que de la doc (un `null` rendu par `map` n'est pas émis, `join` sur des éléments qui ne sont pas des listes émet la clé seule, `split` de Java qui supprime les chaînes vides finales) ont chacun leur cas.

### Trace d'exécution

Décidé (ADR 0016) : `run` rend une trace, faite du plan du réseau (nœuds, liens nommés, postes des process) et des événements ordonnés (`emit`, `deliver`, `discard`, `view`, `close`, tâches). Elle note la filiation de chaque valeur, et les tâches portent un temps simulé. L'écran de niveau la rejoue (ADR 0015).

Implémenté dans `packages/sim/src/trace.ts` (`RunResult.trace`), pour les sources et les opérateurs actuels :
- **Nœuds** : `of`, `fromPath`, `fromList`, `fromFilePairs`, `map`, `filter`, `view`, `splitCsv`, `join`, `mix`, `branch`, `groupTuple`, `combine`, `collect`, `toList`. Chacun est placé à la position du nom de la méthode.
- **Liens** : un lien par abonnement. Un lien porte le nom de la première variable qui reçoit le channel (`tiles = …`), ou de son étiquette pour une sortie de `branch` (`sorted.oil`), et la sortie du nœud qu'il lit (`output`, complément de l'ADR 0016). `set` et les sorties de process viendront avec ces constructions.
- **Événements** :
  - chaque valeur émise reçoit un identifiant et ses parents ;
  - `view` donne son rang dans `viewLines` et dans la sortie standard ;
  - `close` est enregistré quand la fin d'un lien est délivrée ;
  - une erreur d'exécution termine la trace.
- **Rejets** : `filter`, `map-null`, `join-unmatched` (à la fermeture des deux entrées), **`split-empty`** quand un fichier passé à `splitCsv` ne donne aucune ligne, et **`branch-none`** quand aucune étiquette de `branch` ne convient (complément de l'ADR 0016).
- **Garanties** vérifiées par `trace.test.ts`, sur tous les cas de conformité et cinq graines :
  - même graine, même trace ;
  - les `view` donnent exactement `viewLines` ;
  - le bilan : toute valeur émise est délivrée sur chaque lien, puis consommée ou écartée ;
  - le plafond de 100 000 événements.

## Sous-ensemble du langage

### Groovy utile (acte 1)

- `def` (avec annotation de type optionnelle `def a: Integer = 1`, ignorée ou vérifiée simplement) ;
- nombres, booléens, `null`, chaînes simples, doubles (interpolées `"${x}"`), multilignes ;
- listes `[1, 2]`, maps `[id: 'S1', cond: 'A']`, accès `m.id`, `m['id']`, `l[0]`, `l[-1]` ;
- opérateurs arithmétiques, comparaisons, `&&`, `||`, `!`, `?.`, `?:`, `in`, `as`, `+=`, `-=` (sur une variable seulement) ;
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

## Données : la carte et ses tuiles

- Une carte = un ensemble de relevés JSON, un par tuile (`map/tiles/B07.json`), plus des fichiers annexes éventuels (`map/terrain.csv`, `map/zones.csv`).
- Schéma d'un relevé : `{ tile, zone, terrain, pollutants: { <id>: <concentration> } }` ; identifiants de polluants, stations et terrains : glossaire de `02-univers.md`.
- **État de la carte** : calculé à partir des fichiers publiés par le pipeline (relevés traités) ; une tuile est propre quand toutes ses concentrations sont sous le seuil du niveau. La visualisation lit cet état à chaque fin de tâche.

## Stations virtuelles et mini-shell

Décidé par l'ADR 0011 et implémenté dans `packages/stations` :
- le cœur `treat(station, relevé)` n'utilise ni Node ni le DOM, et le simulateur l'importe tel quel ;
- la commande `station`, qui enveloppe ce cœur, sert au vrai Nextflow (mode local et conformité) ;
- la formule (entière, déterministe), les résidus et les valeurs sont dans `02-univers.md` (glossaire).

Vérifié avec le vrai Nextflow 26.10.7 : une commande placée dans le `bin/` du projet est trouvée par les tâches, et ses erreurs apparaissent dans le bloc « Command error ».

Un process lance normalement de vrais outils. Dans le simulateur, il lance des **stations de traitement** :

- chaque niveau liste les stations disponibles (`stations:` dans le YAML) ;
- une station est une commande (`station <id> --in B07.json --out B07.treated.json [--residue B07.residue.json]`) implémentée en TypeScript : elle lit un relevé, applique son efficacité (selon polluant et terrain), écrit le relevé traité et, le cas échéant, un fichier de résidus ;
- chaque station déclare sa durée, sa mémoire, ses CPU et son coût simulés en fonction de la tuile (paramètres du glossaire, surchargés par le niveau) ;
- un mini-shell interprète le script : variables, `$( )` minimal, tubes `|`, redirections `>`, `>>`, `2>`, `&&`, `;`, codes de sortie ; une commande inconnue renvoie le code 127 ;
- commandes utilitaires : `echo`, `cat`, `head`, `tail`, `wc`, `sort`, `uniq`, `cut`, `grep` (motif simple), `mkdir`, `cp`, `mv`, `touch`, et `jq` réduit (lecture d'un champ) ;
- les stations sont **déterministes** : même relevé, même station, même terrain, même résultat. Le hasard ne vient que de l'ordonnancement (ordre de fin, interruptions spot), toujours à graine.

Pour la conformité, chaque station a un équivalent en script (Python ou Node) dans `conformance/stations/`, appelé par le vrai Nextflow sous le même nom de commande.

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

Après une réussite, le jeu affiche quatre scores :

| Score | Défini comme | Mieux si |
| --- | --- | --- |
| Dépollution | part de la pollution initiale éliminée, pondérée par polluant | plus haut |
| Durée | temps simulé du premier lancement à la fin | plus bas |
| Coût | coût des stations + heures CPU réservées (y compris échecs) ; actes cloud : instances + stockage + transferts | plus bas |
| Résidus | résidus non traités et émissions (incinérateur) en fin de pipeline | plus bas (0 = *zero emit*) |

Informations secondaires : nombre de tâches, tâches échouées, heures CPU.

Chaque score est placé sur un histogramme construit à partir de solutions de référence fournies avec le niveau. Le joueur peut rejouer pour optimiser un axe ; ses meilleurs scores sont gardés localement. Le classement entre joueurs est décrit dans `11-classement.md`.

### Variantes de carte

Un niveau peut déclarer un **générateur de variantes** (graine → carte de même structure, valeurs différentes). Le classement utilise des variantes cachées pour qu'une solution qui écrit les résultats en dur échoue. Le générateur est déterministe et vit dans le YAML du niveau (paramètres) ou dans `packages/levels` (algorithme commun).

## API (esquisse)

Ce qui existe déjà : `lintScript(text)` et `run(script, { files, seed })`, synchrone (voir plus haut). L'esquisse ci-dessous est la cible ; `run` deviendra asynchrone si les stations ou le temps simulé l'exigent.

```ts
// packages/sim/src/index.ts — esquisse, à affiner au jalon 0
export interface RunOptions {
  files: Record<string, string>;          // système de fichiers virtuel initial
  stations: StationRegistry;              // stations virtuelles autorisées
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
  map: MapState;                          // état final de chaque tuile
  timeline: MapEvent[];                   // changements d'état des tuiles, horodatés (pour l'animation)
  scores: { depollution: number; wallTime: number; cost: number; residue: number };
  metrics: { cpuHours: number; taskCount: number; failedTasks: number };
  cache: CacheSnapshot;
  error?: NfError;                        // erreur façon Nextflow + explication pédagogique
}

export function run(script: string, opts: RunOptions): Promise<RunResult>;
export function lint(script: string): Diagnostic[];
```

## Tests

- unitaires (vitest) par opérateur, par construction Groovy, par station virtuelle, par modèle d'exécuteur ;
- conformité : `conformance/cases/<nom>/` contient un script, des fichiers, la sortie attendue ; le même cas est lancé dans le simulateur et dans le vrai Nextflow ;
- tests de propriétés sur l'ordre : un résultat déclaré « non ordonné » doit être identique, au tri près, pour 20 graines différentes.

### Premier sous-ensemble process (acte 4.1, #101)

Le contrat opt-in et ses limitations sont décrits dans [act4-first-process.md](act4-first-process.md). Le worker du jeu fournit la capacité `executeStationTask` du paquet stations, qui reconnaît exclusivement la commande sieve à deux arguments fichier. Pas de shell général. Le simulateur n'importe pas le métier. Le nouveau contrôle `task_outputs` compare le contenu réel ; la projection de la parcelle conserve l'identité des relevés et n'interprète pas une certification comme une disparition des polluants. Les autres formes de process, parallélisme, cache, résidus et directives restent hors périmètre.
