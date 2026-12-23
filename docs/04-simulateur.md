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
- **`include`** : au lint du fichier principal seul, le module inclus n’est pas lu ; les noms inclus sont tenus pour définis, sans vérifier qu'ils existent dans le module, ni leur nombre de paramètres.
- **Scripts typés** (`nextflow.enable.types`), `record`, `enum`, `agent` : hors sous-ensemble ; leurs noms sont connus, leur contenu n'est pas vérifié. L'interpréteur les refusera.
- Les avertissements « paranoïaques » de Nextflow ne sont pas reproduits : `nextflow lint` ne les affiche pas.
- Références : [Syntax](https://nextflow.io/docs/edge/reference/syntax.html), [Semantics](https://docs.seqera.io/nextflow/reference/semantics), [Strict syntax](https://docs.seqera.io/nextflow/strict-syntax).

### Exécution (`run`)

`run(script, { files, seed })` vérifie le script comme `lintScript` (il ne tourne pas s'il y a une erreur), exécute le corps du workflow d'entrée, ce qui câble le réseau de channels, puis fait tourner ce réseau. Rend la sortie standard (`println` et `view`), les lignes de `view` à part, les diagnostics et l'erreur éventuelle (`unsupported` ou `script`, avec sa position). Code dans `src/runtime/` :

- `values.ts` : valeurs Groovy (chaîne, entier, booléen, `null`, liste, map ordonnée, chemin, closure), avec le `toString`, la vérité et l'égalité de Groovy ;
- `vfs.ts` : fichiers virtuels sous le dossier de lancement `/launch`, préfixe retiré des sorties comme dans `07-format-niveau.md` ; glob `*`, `?` et `{a,b}` (sans imbrication) sur un niveau, fichiers cachés exclus ; `[…]` et `**` refusés ; chemin sans glob rendu même s'il n'existe pas ;
- `dataflow.ts` : channels de file et opérateurs ; à chaque pas, l'ordonnanceur tire (générateur à graine) un lien qui a un message en attente ; l'ordre est gardé dans un lien, pas entre liens, comme entre les fils du vrai Nextflow ;
- `ranges.ts`, `cast.ts`, `exceptions.ts` : intervalles entiers `1..3`, `1..<3` (une liste pour toutes les méthodes, affichée `1..3`, lue comme la liste de ses nombres dans un GString ; `channel.of(1..3)` les déplie, `channel.of([1..3])` non), indexation d'une liste ou d'une chaîne par un intervalle (`l[1..2]`, `s[-2..-1]`, `l[2..0]`) et par un entier négatif, avec les messages d'erreur réels ; `as` vers `Integer`, `String`, `Boolean`, `List`, `Map` (les autres types sont refusés) ; `assert` (un échec donne la première ligne du vrai message, la source de l'instruction `assert x == 4` ; le dessin des valeurs qui suit n'est pas reproduit, et un échec avec message `assert c : 'm'` ou sur plusieurs lignes est refusé) ; `try`/`catch` avec des types connus (`Exception`, `RuntimeException`, `IllegalArgumentException`, `NumberFormatException`, `ArithmeticException`, `NullPointerException`, `IndexOutOfBoundsException`, `IOException`), `e.message`, jamais pour un refus du simulateur ; un échec d'`assert` n'est pas attrapé par `catch (e)`, comme dans Java (cas `ranges`, `ranges-channels`, `as-cast`, `try-catch`) ;
- `params` et workflows nommés : le bloc `params { }` typé (`Integer`, `String`, `Boolean`, avec `?` pour une valeur facultative ; un paramètre sans valeur est une erreur, sauf un booléen qui vaut `false`) et le `params.x = valeur` hérité, dans l'ordre ; lecture de `params.x` partout, y compris dans un workflow nommé ou une closure ; `params` seul est une map. Workflows nommés avec `take:`, `main:`, `emit:` (nom, affectation ou expression seule), appelés depuis le workflow d'entrée ou un autre ; un appel rend les sorties, qui se lisent `r.nom` ou `w.out.nom` (le dernier appel fait par le workflow qui s'exécute : un workflow ne voit que ses propres appels, et l'erreur réelle apparaît sinon ; cas `workflow-out-scope`) ; une seule sortie s'utilise comme un channel (`w(x).view()`, `w.out.mix(y)`). Les paramètres de lancement sont vérifiés en 5.3. Cas `params-block`, `params-legacy`, `workflow-named`, `workflow-nested`, `workflow-out` ;
- `operators.ts` : `channel.of`, `channel.fromPath` (options `type`, `hidden`, `maxDepth`, `checkIfExists`, `**`, liste de motifs), `channel.fromList` (un élément par entrée de la liste, quand `channel.of(liste)` émet la liste entière), `channel.fromFilePairs` (options par défaut : paires de deux fichiers, triés par nom, clé donnée par `readPrefix`, fichier sans partenaire écarté ; plus de deux fichiers pour une clé refusé), `mix` (l'ordre de chaque source est gardé, pas leur entrelacement), `map` (un résultat `null` n'est pas émis), `filter`, `view` (avec ou sans closure), `splitCsv` (`header: true`, `sep`), `join` (sans options ; éléments sans correspondance abandonnés), `branch` (closure à étiquettes réécrite comme le fait l'analyseur strict, `OpCriteriaVisitor` : instructions avant la première étiquette, première condition vraie, valeur = dernière expression du bloc ou les paramètres ; `return valeur` en fin de bloc accepté, ailleurs refusé ; sortie inconnue avec le message réel), `groupTuple` (sans options : clé en position 0, groupes émis à la fin dans l'ordre d'apparition de leur clé), `combine` (sans options, avec un channel : chaque élément s'apparie à tout ce qui est déjà arrivé de l'autre côté, listes dépliées), `collect` (sans closure : déplie les listes d'un niveau, rien pour un channel vide) et `toList` (`[]` pour un channel vide), chacun porté de sa source Nextflow 26.10.7. `collect` et `groupTuple` rangent leurs valeurs dans un **sac** (`ArrayBag` de Nextflow, `Bag` ici) : une liste en tout point, sauf que `view` affiche un sac de premier niveau à la manière d'`inspect`, chaînes entre apostrophes (`['A01', 'A02']`), alors que `"${sac}"`, `println` et un sac dans une liste l'affichent sans (cas `collect-display`) ;
- `interpreter.ts` : évaluation de l'AST ; méthodes Groovy prises en charge : chaînes, dans `string-methods.ts`, celles de la page String de la référence (`contains`, `startsWith`, `endsWith`, `indexOf` et `lastIndexOf` avec ou sans position, `substring`, `tokenize`, `replace`, `replaceAll` et `replaceFirst` avec une expression régulière limitée à ce que Java et JavaScript lisent pareil, `trim`, `strip`, `stripLeading`, `stripTrailing`, `reverse`, `length`, `size`, `isEmpty`, `isBlank`, `isInteger`, `toInteger`, `toBoolean`, `readLines`, `toUpperCase`, `toLowerCase`, `split` sans caractère d'expression régulière), l'opérateur `*` (`'ab' * 3`) et l'indexation `s[i]` ; refusés avec un message : décimaux et Long (`toDouble`, `isLong`…), `md5`, `sha256`, `execute`, `stripIndent`, les intervalles `s[1..2]`, et ce que la page ne documente pas (`padLeft`, `take`…) ; cas `string-methods`, listes (`size`, `isEmpty`, `first`, `last`, `contains`, `indexOf`, `join`, `toList`, `collect`, `findAll`, `find`, `each`, `sum` sur des entiers, `[]` donnant `null`, `groupBy`), maps (`size`, `keySet`, `values`, `containsKey`, `each`, `collect`, `findAll` (rend une map), `find` (rend une entrée, affichée `k=v`), `any`, `every`, `count`, `findResults` (sans les `null`), `groupBy` (chaque groupe est une map), `collectEntries` (la closure rend une map d'une entrée ou une paire `[clé, valeur]`), `inject(initial) { acc, entrée -> … }`, avec une closure à un paramètre, l'entrée `e.key` / `e.value`, ou à deux, clé et valeur ; `sum` avec closure est refusé car le vrai Nextflow le refuse, cas `map-iteration` ; les autres, cas `map-gaps`). `map + map` (une nouvelle map, la droite l'emporte). Lecture d'un relevé (ADR 0019, acte 3) : `new groovy.json.JsonSlurper().parseText(texte)`, seul `new` accepté, qui rend maps et listes dans l'ordre du texte (nombres décimaux et clés numériques refusés), la propriété `text` d'un fichier, et la fonction `file(chemin)` (sans motif glob). Opérateur `in`, qui est le `isCase` de Groovy : appartenance pour une liste, **vérité de la valeur** pour une map (`'k' in [k: 0]` vaut `false`). Fonctions de premier niveau `def f(x) { … }`, sans type ni valeur par défaut. Elles ne voient que leurs paramètres et les autres fonctions, et rendent leur dernière expression.

- Depuis le niveau 5.4, le simulateur résout à l’exécution `include { SIEVE } from './modules/sieve'` dans les fichiers virtuels fournis par le niveau. Il lit `modules/sieve.nf`, vérifie son unique process autonome et le branche sur le workflow appelant. La carte et le flux reçoivent les mêmes événements que pour un process déclaré sur place. Pas d’alias, d’inclusion imbriquée, de chargement externe, de chemin absolu ni de parcours de dossiers. Le code de départ et la solution sont vérifiés avec le module par Nextflow 26.10.7. Décision du propriétaire du 23 décembre 2026 pour les modules locaux de 5.4.

Tout le reste lève `UnsupportedFeature` (« … is not supported by the simulator: play this level in local mode ») : process et modules hors du sous-ensemble vérifié, `new`, `throw`, autres opérateurs et options. Le message est en anglais pour l'instant ; le jeu le traduira.

Conformité : `conformance/cases/<nom>/` (un `main.nf` et ses fichiers), enregistrés avec le vrai Nextflow par `conformance/record-runs.ts` dans `conformance/runs.json`, avec la solution de chaque niveau en mode navigateur. `src/conformance.test.ts` rejoue chaque cas sur 20 graines et vérifie aussi les `checks` des niveaux (`view`, `uses_operator`, `exit`). Les comportements tirés des sources plutôt que de la doc (un `null` rendu par `map` n'est pas émis, `join` sur des éléments qui ne sont pas des listes émet la clé seule, `split` de Java qui supprime les chaînes vides finales) ont chacun leur cas.

### Trace d'exécution

Décidé (ADR 0016) : `run` rend une trace, faite du plan du réseau (nœuds, liens nommés, postes des process) et des événements ordonnés (`emit`, `deliver`, `discard`, `view`, `close`, tâches). Elle note la filiation de chaque valeur, et les tâches portent un temps simulé. L'écran de niveau la rejoue (ADR 0015).

Implémenté dans `packages/sim/src/trace.ts` (`RunResult.trace`), pour les sources et les opérateurs actuels :
- **Nœuds** : `of`, `fromPath`, `fromList`, `fromFilePairs`, `map`, `filter`, `view`, `splitCsv`, `join`, `mix`, `branch`, `multiMap`, `collate`, `transpose`, `merge`, `splitText`, `groupTuple`, `combine`, `collect`, `toList`. Chacun est placé à la position du nom de la méthode.
- **Liens** : un lien par abonnement. Un lien porte le nom de la première variable qui reçoit le channel (`tiles = …`), ou de son étiquette pour une sortie de `branch` (`sorted.oil`), et la sortie du nœud qu'il lit (`output`, complément de l'ADR 0016). `set` et les sorties de process viendront avec ces constructions.
- **Événements** :
  - chaque valeur émise reçoit un identifiant et ses parents ;
  - `view` donne son rang dans `viewLines` et dans la sortie standard ;
  - `close` est enregistré quand la fin d'un lien est délivrée ;
  - une erreur d'exécution termine la trace.
- **Rejets** : `filter`, `map-null`, `join-unmatched` (à la fermeture des deux entrées), **`split-empty`** quand un fichier passé à `splitCsv` ne donne aucune ligne, **`branch-none`** quand aucune étiquette de `branch` ne convient (complément de l'ADR 0016), **`group-incomplete`** quand un groupe de `groupTuple` n'atteint pas `size` et que `remainder` n'est pas demandé, **`combine-unmatched`** quand un élément de `combine` ne trouve aucun partenaire de même clé, et **`merge-unmatched`** quand un élément de `merge` n'a pas de vis-à-vis.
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

## Inventaire de couverture

État réel au 2026-12-15 (simulateur à `main`, Nextflow 26.10.7), relevé dans `packages/sim/src/runtime` et `conformance/cases` (#137, ADR 0027). **Cet inventaire fait foi** : les listes de « Sous-ensemble du langage » ci-dessus décrivent la cible, pas ce qui est déjà en place.

Quatre états :

- ✅ **vérifié** : pris en charge, avec le cas de `conformance/cases/` (ou le niveau) qui le couvre ;
- ⏳ **refusé, pas encore fait** : `UnsupportedFeature` ; faisable dans le navigateur, à ajouter avec un cas de conformité ;
- 🚫 **refusé, hors navigateur** : exige une vraie exécution (conteneur, scheduler, réseau, système de fichiers réel) ; le message renvoie au mode local.
- 🟡 **implémenté, non vérifié** : le code existe mais aucun cas de `conformance/cases/` ne le cite ; à vérifier avant de s'y fier.

Les références sont celles de `sources.md`. Une construction qui n'apparaît pas ci-dessous est ⏳ par défaut. `⚠ doc` signale une construction que la doc annonçait à tort comme prise en charge.

### Syntaxe stricte et sémantique ([strict-syntax](https://docs.seqera.io/nextflow/strict-syntax), [syntax](https://nextflow.io/docs/edge/reference/syntax.html))

| Construction | État | Preuve ou remarque |
| --- | --- | --- |
| Analyse, `lintScript`, diagnostics de syntaxe stricte | ✅ | `conformance/parser/` (46 fichiers) |
| `def`, `println`, chaînes simples, GString `"${x}"` | ✅ | `groovy-act1`, `println-values` |
| Entiers (`Integer`), booléens, `null`, listes, maps | ✅ | `lists-maps`, `groovy-act1` |
| `+ - * %`, `/` exact, comparaisons (nombres, chaînes), `==`, `!=`, `&&`, `\|\|`, `!`, `-x` | ✅ | `groovy-act1`, `groovy-more` |
| Ternaire, `?:`, `?.`, `in` (liste, map) | ✅ | `groovy-more`, `groovy-act1` |
| `+=`, `-=` sur une variable | ✅ | `compound-assign` |
| `<<` sur liste et map ; `+` sur deux maps | ✅ | `left-shift`, `map-plus` |
| `if` / `else`, `return`, fonctions `def f(x)` | ✅ | `groovy-act1`, `read-json` |
| Closures à paramètres explicites, déstructuration | ✅ | `closure-groovy`, `map-destructure` |
| Closure à un seul paramètre sur une map (entrée de map) | ✅ | `map-iteration` |
| `*=`, `/=`, `%=`, `**=` | ✅ | `numbers` |
| Affectation sur une propriété ou un index (`m.k = v`, `m['k'] = v`, `l[i] = v`, avec `+=`, `-=`, `*=`, `/=`, `%=`), liste complétée de `null` après la fin | ✅ | `assign-members` ; hors d'une map ou d'une liste (une chaîne, un chemin…) : refusé |
| `++`, `--`, affectation composée sur un tuple | ⏳ | `x++` est refusé aussi par la syntaxe stricte |
| Comparaisons `<`, `<=`, `>`, `>=`, `<=>` avec `null` (`null` est plus petit que toute valeur) | ✅ | `null-compare` |
| Décimaux (`1.5`, `BigDecimal`), `/` (toujours un `BigDecimal` : `10 / 4` donne `2.5`), `%` et `**` à exposant entier positif, comparaisons et `==` numériques | ✅ | `numbers`, `numbers-methods` |
| `& \| ^ ~ << >>` sur entiers, `intdiv`, `abs`, `round`, `toInteger` sur décimal | ✅ | `numbers`, `numbers-methods` |
| `Long`, `Double` (`**` à exposant négatif ou décimal), entiers hors de la plage `Integer`, littéraux à exposant ou à suffixe | ⏳ | refusés avec un message ; le comportement de Groovy (promotion, boucle) n'est pas reproduit |
| `<=>` sur entiers, chaînes et décimaux | ✅ | `list-methods`, `list-decimals` |
| Comparaison de types mixtes (nombre et chaîne), `=~`, `==~` | ⏳ | |
| Intervalles `1..3`, `1..<3`, descendants, indexation `l[1..2]`, `s[-2..-1]` ; `as` vers `Integer`, `String`, `Boolean`, `List`, `Map` | ✅ | `ranges`, `ranges-channels`, `as-cast` |
| `instanceof`, `new` (hors `JsonSlurper`), `as` vers un autre type, intervalles de chaînes ou de décimaux | ⏳ | refusés avec un message |
| Spread `*.` sur une liste, un ensemble ou une map (entrées), propriété ou méthode, `null` conservé ; `liste.propriété` (GPath) | ✅ | `spread` |
| `*` dans les appels (`f(*liste)`) | ⏳ | |
| `assert`, `try`/`catch` (types d'exception connus, `e.message`) | ✅ | `try-catch` ; le message d'un échec d'`assert` se limite à sa première ligne |
| `throw`, étiquettes d'instruction | ⏳ | |
| Fonctions à paramètres typés ou par défaut (évalués dans la fonction, après les paramètres précédents), type de retour, déclarations typées (`String s = ...`, `int n`, `List<String> xs`) | ✅ | `typed-declarations` ; le type est lu et **ignoré**, comme le fait la syntaxe stricte à l'exécution (`int n = 3.7` garde 3.7) ; une valeur par défaut qui n'est pas en dernier : refusé |
| Closures à paramètres typés ou par défaut | ⏳ | |
| Arguments nommés dans un appel de fonction | ⏳ | |
| `for`, `while`, `switch`, `class`, `import`, `x++` dans l'expression | refusé par la syntaxe stricte | message de `nextflow lint`, pas du simulateur |
| `params` (bloc typé et `params.x = v`), workflows nommés, `take:`/`main:`/`emit:`, `w.out` | ✅ | `params-block`, `params-legacy`, `workflow-named`, `workflow-nested`, `workflow-out` |
| `include`, `publish:`, `output {}`, surcharge de `params` en ligne de commande | ⏳ | `include` refusé : un niveau est un seul fichier |
| `onComplete:`, `onError:`, handlers de workflow | ⏳ | |
| Scripts typés (`nextflow.enable.types`), `record`, `enum`, `agent` | ⏳ | contenu non vérifié par `lintScript` non plus |
| `nextflow.config` : `params`, `process {}` (directives, `ext.*`, sélecteurs `withName:` et `withLabel:`), `executor {}`, `env`, `docker`, `workDir`, `profiles {}` — lecture et résolution (`config/`) | ✅ | `config-scopes`, `config-selectors`, `config-profiles`, `config-profiles-order`, `config-merge`, comparés à `nextflow config -flat` ; valeurs littérales seulement |
| `nextflow.config` : closures, variables, expressions, `includeConfig`, textes multi-lignes ou interpolés | ⏳ | refusés avec un message ; les quantités `4.GB` / `1.h` sont lues (✅ `config/quantities`, affichées `'4 GB'`, `'1h'` comme le fait Nextflow) ; les sélecteurs sont résolus par process (voir la ligne suivante) |
| `params` de `nextflow.config`, profils (`-profile a,b`) et paramètres de lancement (`--nom valeur`, champ de niveau `launch`) | ✅ `launch/*` | priorité ligne de commande > profils (le dernier gagne) > config > défaut du script ; params typés contrôlés (`Parameter \`x\` with type Integer cannot be assigned to text [String]`), paramètre de lancement non déclaré refusé, paramètre de config non déclaré ignoré ; syntaxe héritée : la ligne de commande donne toujours du texte. Sans profil explicite, le profil `standard` s’applique s’il est déclaré |
| `task.*` dans le script d'un process (`${task.cpus}`, `memory`, `time`, `attempt`, `process`, `index`, `queue`, `tag`, `maxRetries`) et directives en closure (`cpus { 2 * task.attempt }`, `memory { task.cpus * 512.MB }`, `tag { "t${x}" }`) ; réglages `process {}` de la config appliqués par tâche | ✅ `task/*` | priorité générique < directive < `withLabel:` < `withName:` (un sélecteur remplace même une closure) ; `task.name` (null dans un bloc `script:`), `task.ext`, `task.hash`, closures sur d'autres directives (`errorStrategy`…), `maxForks`/`errorStrategy` posés par la config : refusés avec un message. `task.attempt` vaut 1 au départ et 2 lors de l’unique reprise du modèle 8.3 ; `null` dans une closure veut dire « non réglé » (`cpus` vaut alors 1), comme le nombre 0 pour `memory` et `time`, et `cpus 0` donne 1 (sondé) ; `cpus` négatif dans une closure échoue comme Nextflow ; `tag` accepte toute valeur, écrite en texte (✅ `task/edges`) ; une quantité nulle écrite en texte (`'0 GB'`) est refusée. `n * 512.MB` et `1.5 * 1.h` (nombre à gauche) lus comme `512.MB * n` (✅ `unit-multiply-left`) |
| Poste simulé (`infrastructure.model` égal à `local`, ADR 0029) | ✅ `resource-admission.test.ts` | Le niveau fixe la capacité. Les directives et les profils déterminent la demande de chaque tâche. Une tâche qui excède la capacité totale échoue. Si les ressources sont occupées, elle attend. L’ordre de réveil et les durées sont simulés. |
| Réglages d'un process après configuration (`processSettings`) : réglage générique < directive du process < `withLabel:` < `withName:`, dans l'ordre du fichier à l'intérieur d'une famille ; motifs en expression régulière sur le nom entier, `!` pour nier | ✅ | `config-process/precedence`, `label-order`, `patterns`, `profile-selectors`, comparés au `task.*` d'un vrai process `exec:` ; motifs avec `:` ou échappement refusés |
| `file(...)` sans glob ; propriétés `name`, `baseName`, `simpleName`, `extension`, `text` | ✅ | `read-json`, `from-path-glob`, `from-file-pairs` |
| `file(...)` avec glob | ⏳ | |
| Autres propriétés et méthodes de chemin (`parent`, `size()`, `exists()`, `readLines()`…) | ⏳ | à lire dans la page `Path` de `stdlib-types` |
| `System.getenv`, `env`, `workflow.*`, `nextflow.*`, `projectDir` | ⏳ | `projectDir` et `launchDir` à traiter avec `include` |
| `error()`, `log.info`, `sleep`, `print`, `printf` | ⏳ | `println` seul est vérifié |

### Types de la bibliothèque standard ([stdlib-types](https://www.nextflow.io/docs/latest/reference/stdlib-types.html))

`String`

| Méthode | État | Preuve |
| --- | --- | --- |
| `size`, `toUpperCase`, `toLowerCase`, `trim`, `startsWith`, `endsWith`, `replace` (texte littéral), `toInteger`, `split` (séparateur sans caractère d'expression régulière) | ✅ | `groovy-more`, `closure-groovy`, `lists-maps` |
| `contains`, `startsWith`, `endsWith`, `indexOf`, `lastIndexOf` (avec ou sans position), `substring`, `tokenize`, `replaceAll`, `replaceFirst` (expression régulière limitée à ce que Java et JavaScript lisent pareil), `strip`, `stripLeading`, `stripTrailing`, `reverse`, `length`, `isEmpty`, `isBlank`, `isInteger`, `toBoolean`, `readLines`, `'ab' * 3`, `s[i]` | ✅ | `string-methods` |
| `charAt`, `repeat`, `padLeft`, `padRight`, `take`, `drop`, `capitalize`, `matches`, `=~` | ⏳ | la page String de la référence ne documente pas `padLeft` et les autres ; refusés avec un message |
| `toFloat`, `toDouble`, `toLong`, `isDouble`, `isFloat`, `isLong`, `md5`, `sha256`, `execute`, `stripIndent` | ⏳ | refusés avec un message ; certains (`toDouble`) peuvent être repris avec les décimaux |

`List` (et collections)

| Méthode | État | Preuve |
| --- | --- | --- |
| `size`, `isEmpty`, `first`, `last`, `contains`, `indexOf`, `join`, `toList` | ✅ | `lists-maps`, `groovy-more` |
| `collect`, `findAll`, `each` (un paramètre) | ✅ | `lists-maps`, `groovy-act1`, `groovy-more` |
| `find` | 🟡 | aucun cas ne le cite |
| `sum` (entiers, chaînes, listes ; avec closure) | ✅ | `groovy-act1`, `read-json`, `list-methods` |
| `groupBy` | ✅ | `groovy-act1` |
| `[i]`, `[-i]` (`null` après la fin, erreur avant le début), `l[1..2]` | ✅ | `lists-maps`, `ranges` ; l'erreur : `try-catch` |
| `any`, `every`, `inject` (avec ou sans valeur initiale), `max`, `min`, `toSorted`, `toUnique` (sans closure, avec clé, avec comparateur), `sort`, `unique` (en place, `false` pour une copie), `flatten`, `join()`, `collectMany`, `take`, `takeWhile`, `drop`, `count` (valeur ou closure), `collectEntries`, `eachWithIndex`, `plus` et `+`, `minus` et `-`, `reverse`, `head`, `tail`, `init`, `subList`, `withIndex`, `collate`, `intersect` | ✅ | `list-methods`, `list-methods-more`, `list-sort-unique`, `list-gaps`, `list-decimals` |
| `getIndices`, `toSet` | ⏳ | refusés exprès : le premier rend un intervalle, le second un `Set` dont l'ordre d'affichage vient du hachage de Java |
| `each`/`collect` à deux paramètres sur une liste de listes (déstructuration) | ⏳ | |

`Map`

| Méthode | État | Preuve |
| --- | --- | --- |
| `size`, `keySet`, `values`, `containsKey`, `m.k`, `m['k']`, `+` | ✅ | `lists-maps`, `map-plus` |
| `each` avec closure à deux paramètres | ✅ | `lists-maps`, `left-shift` |
| `each`, `collect`, `findAll`, `find`, `any`, `every` sur une map (une ou deux paramètres) | ✅ | `map-iteration` |
| `inject`, `groupBy`, `count`, `collectEntries`, `findResults`, `sum` sur une map | ✅ | cas `map-gaps` (#149) ; `sum` avec closure et `collectEntries()` sans closure : refusés, le vrai Nextflow échoue |
| `get` (avec valeur par défaut, qui est rangée dans la map), `getOrDefault`, `isEmpty`, `entrySet`, `getKey`, `getValue`, `eachWithIndex`, `containsValue`, `put`, `putAll`, `remove`, `clear`, `subMap`, `countBy`, `sort`, `toSorted`, `min`, `max`, `inject { acc, k, v }`, `toString()` | ✅ | `map-methods` |
| `withDefault`, `-` entre deux maps, `max`/`min` avec une closure à deux paramètres lue comme (clé, valeur) | ⏳ | refusés avec un message |

`Set`, `Integer`, `Boolean`, `Duration`, `MemoryUnit`, `Path`, `Bag`, `Record`, `Tuple`

| Construction | État | Remarque |
| --- | --- | --- |
| `Integer` : opérations de base | ✅ | voir syntaxe |
| `Integer` : `abs`, `max`, `min`, `toString`, `intdiv`, `pow` | ⏳ | |
| `Set` : `toSet()` (un `HashSet`, affiché dans l'ordre de sa table, que `sets.ts` reproduit), `as Set` (un `LinkedHashSet`, dans l'ordre d'insertion), `size`, `isEmpty`, `contains`, `in`, `+`, `-`, `intersect`, `<<`, `add`, `==`, `each`, `findAll`, `collect`, `any`, `every`, `find`, `inject`, `sum`, `max`, `min`, `join`, `sort`, `toSorted`, `groupBy`, `first`, `last`, `toList`, `toSet` | ✅ | `sets` (30 listes tirées au hasard, dont `+`, `-`, `intersect`) |
| `Set` : éléments décimaux, listes ou maps, `take`, `drop`, `unique`, `[i]`, `containsAll`, `!in`, `.class` | ⏳ | refusés avec un message ; un décimal ou une liste se range selon un `hashCode` de Java que le simulateur ne reproduit pas |
| `Duration` : `1.h`, `90.min`, `1500.ms` (toutes les unités de la page), `'1h 30m' as Duration`, `1000 as Duration`, `+`, `-` (jamais négatif), `* n`, `/ n`, comparaisons, `==`, `toDays`, `toHours`, `toMinutes`, `toSeconds`, `toMillis` (et `get…`, ou la propriété), affichage de Nextflow | ✅ | `duration` (134 lignes) |
| `Duration` : durée négative, `+ n`, `Duration * Duration`, `==` avec une chaîne, `toMillis` au-delà de `Integer` (un `Long`) | ⏳ | refusés avec un message |
| `MemoryUnit` : `2.GB`, `512.MB`, `1.5.GB` (de `B` à `PB`), `'1.5 GB' as MemoryUnit`, `1024 as MemoryUnit`, `+`, `-` (jamais négatif), `* n`, `/ n`, comparaisons, `==`, `toBytes`, `toKilo`, `toMega`, `toGiga`, `toUnit('MB')` (et `get…`, ou la propriété), affichage de Nextflow | ✅ | `memory` (144 lignes) |
| `MemoryUnit` : `EB` et `ZB`, octets décimaux, quantité négative, `+ n`, chaînes en minuscules, `==` avec une chaîne, `toBytes()` au-delà de `Integer` | ⏳ | refusés avec un message |
| `sort`, `toSorted`, `max`, `min`, `sum`, `unique`, `toUnique` sur des listes de `Duration` ou de `MemoryUnit` (un seul type par liste) | ✅ | `list-units` ; un mélange de types est refusé |
| `Path` : `exists`, `isFile`, `isDirectory`, `isEmpty`, `isHidden`, `isLink`, `size`, `scheme`, `parent`, `resolve`, `/`, `resolveSibling`, `relativize`, `text`, `getText`, `readLines`, `eachLine` (une closure), `getName` et les autres accesseurs ; `files(motif)` | ✅ | `paths` (un dossier `data/` avec fichier vide, caché, à plusieurs points, CRLF) ; limite : un dossier sans fichier n'existe pas dans le système virtuel (`exists()` et `isDirectory()` rendent faux, Nextflow vrai) ; un motif dont le dernier segment commence par un point (`data/.*`) rend les fichiers cachés |
| `Path` : `toString()` (absolu et propre à la machine ; `println(chemin)` est accepté mais affiche le chemin relatif au dossier de lancement, là où Nextflow affiche un chemin absolu), `.parent` du dossier de lancement et son nom (ceux du vrai dossier), `lastModified`, `toUriString`, `size` d'un fichier absent, `resolve('..')`, `eachLine` à deux paramètres, `files` avec options (`hidden`, `type`), `**`, `list`, `eachFile`, `copyTo`, `moveTo`, `delete`, `append`, `write`, `<<` | ⏳ | refusés avec un message ; l'écriture est réservée aux sorties de tâche (`🚫` hors navigateur) |
| `Record`, `Tuple` | ⏳ | hors acte 1 à 4 |
| `JsonSlurper().parseText` (sans décimaux ni clé numérique) | ✅ | `read-json` |
| Autres classes Java/Groovy (`UUID`, `Math`, `LocalDate`, `Random`…) | ⏳ / 🚫 | `Math` et `Integer` seuls, après vérification ; `Random`, horloge : 🚫 (non déterministes) |

### Fabriques de channels ([channel](https://www.nextflow.io/docs/latest/reference/channel.html))

| Fabrique | État | Preuve ou remarque |
| --- | --- | --- |
| `channel.of` | ✅ | `println-values`, `view-values`, niveaux |
| `channel.fromList` | ✅ | `from-list` |
| `channel.fromPath` (un motif, glob `*`, `?`, `{a,b}`) | ✅ | `from-path-glob`, `from-path-braces`, `from-path-view` |
| `channel.fromPath` : options `type` (`file`, `dir`, `any`), `hidden`, `maxDepth`, `checkIfExists`, glob `**` (`**.txt`, `**/*.txt`), liste de motifs | ✅ | `from-path-options` ; `checkIfExists` échoue comme le vrai Nextflow (tests unitaires) |
| `channel.fromPath` : `followLinks`, `glob`, `relative`, classes `[…]`, URL | ⏳ / 🚫 | refusés avec un message ; URL et stockage objet : 🚫 |
| `channel.fromFilePairs` (paires de deux fichiers) | ✅ | `from-file-pairs` |
| `channel.fromFilePairs` : `size`, `flat`, motifs multiples, plus de deux fichiers par clé | ⏳ | |
| `channel.value` | ✅ | `channel-factories` (liste, map, chaîne puis `map`) ; `channel.value(null)` est refusé : le vrai Nextflow ne termine pas |
| `channel.empty` | ✅ | `channel-factories` (avec `ifEmpty`) |
| `channel.topic`, `channel.watchPath` | ⏳ / 🚫 | `watchPath` 🚫 ; `topic` ⏳ |
| `channel.fromSRA` | 🚫 | réseau |
| `channel.fromLineage` | 🚫 | exige un historique d'exécutions réel |

### Opérateurs ([operator](https://www.nextflow.io/docs/latest/reference/operator.html))

| Opérateur | État | Preuve ou remarque |
| --- | --- | --- |
| `map` (un `null` n'est pas émis) | ✅ | `map-null`, `map-filter` |
| `filter` (closure) | ✅ | `filter-truth`, `map-filter` |
| `view` (avec ou sans closure) | ✅ | `view-values`, `view-closure` |
| `splitCsv` (`header`, `sep`) | ✅ | `split-csv-header`, `split-csv-sep`, `split-csv-blank-line` |
| `join` (clé simple, doublons, valeurs multiples) | ✅ | `join-basic`, `join-bare-key`, `join-duplicates`, `join-multi-values` |
| `join` : `remainder` (un `null` pour le côté absent, et aucun quand les éléments de ce côté ne portent pas tous une valeur), `by` (entier ou liste d'entiers, la clé passe en tête), `failOnMismatch`, `failOnDuplicate` (erreurs comme Nextflow ; `remainder` avec `failOnMismatch` est une erreur, une option inconnue ou de mauvais type aussi) | ✅ | `join-options`, `join-fail-mismatch`, `join-fail-duplicate` ; `by` négatif, hors limites, vide ou non entier : refusé avec un message |
| `groupTuple` (clé en tête ; sans options) | ✅ | `group-tuple`, `group-tuple-shapes` |
| `groupTuple` : `by` (entier ou liste, les positions de clé gardent leur place), `size` (le groupe sort dès qu'il est plein ; `size` ≤ 0 est ignoré), `remainder`, `sort` (`true`, `'natural'`, comparateur à deux paramètres ou clé à un paramètre, chaque liste triée seule), erreurs de Nextflow pour une option inconnue ou mal typée et `sort: false` | ✅ | `group-tuple-options` ; `sort: 'hash'` et `'deep'` (ordre par code de hachage), `by` négatif ou hors du tuple, tri de valeurs non comparables : refusés avec un message |
| `combine` (produit croisé) | ✅ | `combine` |
| `combine` : `by` (entier ou liste ; seuls les éléments de même clé s'apparient, la clé passe en tête) | ✅ | `combine-by` ; `flat`, `by` négatif ou hors d'un élément, un channel de valeur ou une liste en argument : refusés avec un message |
| `mix` (entrées file) | ✅ | `mix` |
| `branch` (étiquettes, condition) | ✅ | `branch-basic` |
| Textes : `take`, `drop`, `takeRight`, `dropRight` (nombre ≥ 0), `capitalize`, `uncapitalize`, `padLeft`, `padRight`, `center` (remplissage d'un caractère), `toList`, `charAt`, `getAt`, `count`, `compareTo` (différence des caractères, comme Java), `equalsIgnoreCase` (ASCII), `isNumber` (chiffres seuls ou décimal simple), `toString`, `formatted` ; `each`, `collect`, `any`, `every`, `find`, `findAll`, `inject` sur les caractères, `eachLine` ; `toString()` d'un nombre ; `sum(initial)` et `sum(initial) { … }` d'une liste | ✅ | `string-methods-more` |
| Méthodes absentes que devine un débutant (`5.max(7)`, `2.pow(3)`, `[1].length()`, `map.sum { ... }`, `'abc'.upper()`...) : erreur d'exécution `Missing process or function name(args)` comme Nextflow, suivie de ce qu'il faut écrire ; seules les méthodes sondées sont listées (`missing-methods.ts`) | ✅ | extraits `error-messages` |
| `channel.fromFilePairs` : `flat: true`, `size: 1` ou `2` ; `toSortedList` sur des listes (la plus courte d'abord, puis élément par élément ; mélange de types refusé) | ✅ | `from-file-pairs-options` |
| Channels de valeur : `filter`, `flatMap`, `flatten`, `toList`, `collect`, `count`, `sum`, `unique`, `last`, `toSortedList`, `ifEmpty`, `subscribe`, `branch` en plus de `map`, `first`, `view` ; résultat de valeur pour `toList`, `collect`, `count`, `sum`, `min`, `max`, `last`, `toSortedList`, `first`, `reduce` quelle que soit la source, de file pour `flatMap` et `flatten` ; `reduce`, `take`, `max`, `min`, `distinct` refusés (Nextflow les refuse ou attend sans fin) | ✅ | `value-channels` |
| `combine` avec un channel de valeur ou une liste (valeur avec valeur : un channel de valeur) ; `splitCsv` : `skip`, `header` en liste de noms, `limit` | ✅ | `combine-value-csv-options` |
| `collate` (taille, pas ≤ taille, `keepRemainder`), `transpose` (colonnes liste, `by`), `merge` (un channel, listes dépliées, s'arrête au plus court), `splitText` (fichier ; `by`, `limit`, closure ; lignes avec leur fin de ligne, `\r\n` ramené à `\n`) ; pas > taille de `collate`, `keepHeader` et autres options refusés | ✅ | `collate-transpose-merge-split-text` |
| Listes : `add`, `addAll`, `remove` (entier : indice ; texte : valeur), `removeAt`, `removeAll`, `removeIf`, `clear`, `pop` et `push` (en tête de liste), `set` ; erreurs d'indice comme Java ; refusés sur le résultat de `collect`/`groupTuple` | ✅ | `list-mutators` |
| `print`, `printf` (`%s %S %d %x %o %n %%`, drapeaux `- 0 +`, largeur, précision du texte ; `%f`, `%,d`, une Map et `null` refusés : dépendent de la langue ou de Java), `instanceof` et `x in Type` (`Integer`, `BigDecimal`, `Number`, `Boolean`, `List`, `Collection`, `Set`, `Map`, `Object`, `Path`, `Duration`, `MemoryUnit` ; `String` refusé : un GString n'en est pas un) | ✅ | `print-printf-types` |
| `~/re/`, `==~`, `=~` (condition, `find`, `groupCount`, `m[i]`, `m[i][j]`), `String.matches`, `filter(~/re/)` (texte entier), `filter(valeur)` et `filter(Type)` (`Integer`, `List`, `Number`…, `String` refusé) | ✅ | `regex-basics`, `filter-type` |
| `branch` : `return valeur` en fin de bloc ; `tuple(a, b)` (la liste `[a, b]`) | ✅ | `branch-return-tuple` |
| `multiMap` (étiquettes, bloc par étiquette, `.set { r }` sur plusieurs sorties ; étiquette répétée et `return` refusés) | ✅ | `multi-map` |
| `collect`, `toList` (sans option) | ✅ | `collect-to-list`, `collect-display` |
| `collect` : closure (une par élément, avant l'aplatissement), `flat`, `sort` (`true`, `false`, comparateur, clé) | ✅ | `collect-options` ; trier des listes ou des types mélangés, et `sort` autre qu'un booléen ou une closure sont refusés ou en erreur comme Nextflow |
| `flatten`, `first` (sur channel file ou valeur) | 🟡 | implémentés ; aucun cas de conformité ni niveau ne les cite (`first` de liste : `lists-maps`) |
| Dérivation implicite en fourche (un channel lu deux fois) | ✅ | `fork` |
| `flatMap`, `unique`, `distinct`, `count` (sans argument, avec une valeur, avec une closure), `take`, `last`, `first { condition }`, `until`, `min`, `max`, `sum`, `reduce`, `concat`, `ifEmpty` (valeur ou closure), `buffer(size:, remainder:)`, `toSortedList` (sans closure, avec clé, avec comparateur), `subscribe`, `set` et `tap` (`{ nom }`), `randomSample(n, seed)` | ✅ | `operators-more` ; `channel.empty` aussi |
| `take(0)`, `randomSample` sans graine, `buffer` positionnel ou avec `skip`, `flatMap` rendant une map, ordre de valeurs mixtes, `ifEmpty(null)`, `reduce` sans valeur initiale sur un channel vide | ⏳ | refusés exprès : `take(0)` ne se termine jamais dans Nextflow 26.10.7, le reste n'est pas vérifiable ou dépend du hasard |
| `merge`, `multiMap`, `collate`, `transpose`, `cross`, `splitText`, `splitJson`, `splitFasta`, `splitFastq`, `collectFile`, `dump`, `toInteger`, `countLines`… | ⏳ | `set` et `subscribe` sont les plus probables chez un débutant |
| Opérateurs sur channel de valeur (autres que `first`, `map`, `view`) | ⏳ | |

### Process et workflow ([process](https://www.nextflow.io/docs/latest/process.html), [reference/process](https://www.nextflow.io/docs/latest/reference/process.html))

Seul un **sous-ensemble opt-in** existe (acte 4.1, `docs/act4-first-process.md`, `runtime/path-process.ts`) : un process à une entrée `path` (ou tuple `val`/`path`) et un script d'une seule commande, exécuté par la capacité `executeStationTask` du jeu, sans shell général.

| Construction | État | Remarque |
| --- | --- | --- |
| Process étroit de l'acte 4.1 (`path` ou tuple, une commande `sieve`) | ✅ | niveaux 4.x, contrôle `task_outputs` |
| Entrée simple `path` avec une liste plate non vide et `stageAs` littéral (nom simple, étoile ou groupe de points d’interrogation) | ✅ | [ADR 0032](adr/0032-listes-de-fichiers-et-stage-as.md), `conformance/check-path-staging.ts` |
| `input:` : `val`, `path`, `tuple`, `env`, `stdin`, `each` | ⏳ | seuls `path` et tuple `val`/`path` sont pris en charge |
| `output:` : `val`, `path`, `tuple`, `stdout`, `emit:`, `optional`, glob de sortie | ⏳ | `emit:` (nom) existe dans le sous-ensemble étroit |
| `script:` interpolé, `shell:`, `exec:`, `stub:` | ⏳ | interprétation de script : mini-shell de `04-simulateur.md` |
| Directives littérales du process étroit : `tag`, `label`, `cpus`, `memory`, `time`, `queue`, `clusterOptions`, `maxRetries`, `errorStrategy`, `maxForks` | ✅ | sondées sur 26.10.7 ; tests unitaires (`path-process.test.ts`) ; réservation des ressources selon le niveau et reprise limitée au modèle 8.3 ; `label` et `errorStrategy` invalides échouent comme Nextflow |
| Directives dynamiques | partiel | Les closures de `memory`, `cpus`, `time`, `tag` et `queue` sont évaluées par tâche. Les stratégies d’erreur dynamiques sont refusées. |
| `container`, `conda`, `module`, `publishDir`, `disk`, `scratch` | 🚫 | Refusées avec un message. |
| `task.attempt`, `task.cpus`, `task.index`, ressources dynamiques | ✅ | Une reprise avec `errorStrategy 'retry'` et `maxRetries 1` dans le modèle 8.3. Voir [la sonde](../conformance/check-retry.ts). |
| Conteneurs (`docker`, `singularity`, `apptainer`), `conda`, `module` | 🚫 | simulés par la station nommée ; une vraie image exige le mode local |
| Sélection de `slurm` par profil et file simulée (archive 8.1) | ✅ | Résolution native de la configuration par `nextflow config -flat`. Réservations de CPU et de mémoire dans le simulateur uniquement. |
| Exécution sur un cluster ou dans le cloud | 🚫 | Aucune soumission à SLURM ni à un fournisseur de calcul. |
| `-resume`, cache, `workDir` navigable | ⏳ | modèle décrit plus haut, pas encore implémenté |
| Workflow d'entrée (appels de process, `channel.of(...) \| proc`) | ✅ | sous-ensemble étroit seulement |
| Workflows nommés, `take:`/`main:`/`emit:`, sous-workflows, `include` | ⏳ | |
| `publish:` / `output {}`, `workflow.onComplete`, `params` | ⏳ | |
| Pipe `\|` et `&` entre channels et process | ⏳ | |
| `nf-test`, `nextflow lint`, `-with-trace`, `-with-report` | 🚫 | mode local |

## Plan de remplissage : familles de PR

Une PR par famille, annoncée sur #137 avant de commencer, avec ses tests unitaires et ses cas de conformité enregistrés avec Nextflow 26.10.7. Ordre de #137 : refus vus par les joueurs, puis pages citées dans les `docs:` des niveaux, puis le reste. Rien ne se fait sans lecture de la page officielle et d'un cas de conformité (règle du dépôt).

**Déjà fait (#134)** : `+=`, `-=`, `<<` sur liste et map, messages de refus qui guident.

**Famille 1 — refus vus par les joueurs (en premier)**
1. **Itération sur une Map** (`each`, `collect`, `findAll`, `find`, `any`, `every` ; closure à un ou deux paramètres) : **en cours, member_B**.
2. **Méthodes de liste de l'acte 1** que la doc annonçait : `any`, `every`, `inject`, `sort`, `unique`, `max`, `min`, `sum` non entier, `flatten`, `take`, `reverse`. `inject` fait partie de ce que le jeu enseigne (`CLAUDE.md`).
3. **Méthodes de chaîne courantes** : `contains`, `substring`, `tokenize`, `isEmpty`, `split` avec expression régulière simple, `replaceAll`, `matches`, `toFloat`/`toBoolean`.
4. **Nombres** : décimaux, division non entière (`BigDecimal`), `**`, `*=`, `/=`, comparaison de types mixtes ; c'est le plus risqué pour la fidélité (formatage), donc cas de conformité nombreux.
5. **`as`, intervalles `1..3`, `new`** limités aux types vérifiés (`as Set`, `as List`, `as Integer`), `assert`, `try`/`catch`, `throw`.

**Famille 2 — pages citées dans les `docs:` des niveaux** (comptage au 2026-12-15 : `process.html` 9, `script.html` 6, `stdlib-types` 3, `operator.html` : `splitcsv`, `join`, `filter` ×2 ; `tolist`, `mix`, `map`, `grouptuple`, `flatten`, `first`, `combine`, `branch` ×1 ; `channel.html` : `value`, `frompath`, `fromlist`, `fromfilepairs` ×1 ; `config.html` ×3, `container.html` ×2, `cache-and-resume.html` ×3)
6. **`script.html`** : le reste du langage hors `stdlib-types` (voir les familles 1.2 à 1.5, `error`, `log.*`).
7. **`stdlib-types`** : `Set`, `Integer`, `Path` (lecture), `Duration`, `MemoryUnit`.
8. **`process.html`** : `input:`/`output:` généraux, `script:` interpolé, directives, `task.*`, mini-shell, workflows nommés, `include`, `params`, `publish:`.
9. **`operator.html`** : options de `join`, `groupTuple`, `combine`, `collect` ; `flatMap`, `unique`, `distinct`, `count`, `take`, `last`, `concat`, `ifEmpty`, `set`, `multiMap`, `tap`, `subscribe`, `splitText` ; opérateurs sur channel de valeur.
10. **`channel.html`** : options de `fromPath` et `fromFilePairs`, `channel.empty`, `channel.topic`, cas dédié pour `channel.value`.
11. **`config.html`, `container.html`, `cache-and-resume.html`** : `nextflow.config` (`process {}`, `withName`, `profiles`, `executor`), conteneur simulé, `-resume` et cache.

**Famille 3 — le reste**
12. Opérateurs rares (`buffer`, `collate`, `transpose`, `cross`, `splitJson`…), `Record`, scripts typés, `agent`.
13. Vérification des 🟡 (`find`, `first`, `flatten`, `channel.value`) par des cas dédiés : à glisser dans les PR 2, 9 et 10.

Les 🚫 ne sont pas des familles : ils restent refusés, avec un message qui nomme le mode local. À chaque PR de famille, mettre à jour cette table, la page `⚠ doc` concernée et `docs/STATUS.md`.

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

### SLURM simulé dans les exercices archivés

Les quatre sections suivantes décrivent les [anciens exercices du centre](../conformance/archive/levels/act-08-regional-centre/). Leur numérotation désigne les cas de test. L’[enquête jouable](adr/0036-enquete-du-pont.md) utilise des scripts de lecture et de traitement des relevés.

Le niveau fixe un profil de lancement et la capacité totale de la file. Le joueur choisit l’exécuteur dans `nextflow.config`. Une configuration compatible peut s’écrire ainsi.

```groovy
profiles {
    standard { process.executor = 'local' }
    cluster { process.executor = 'slurm' }
}
```

Sans `-profile`, Nextflow applique `standard` si ce profil existe. Avec `-profile cluster`, il applique uniquement le profil demandé à la configuration de base. Les cas `config/queue-base`, `config/queue-profile` et `config/queue-name` comparent les réglages résolus à la sortie de `nextflow config -flat` sur la version épinglée. Ils ne soumettent aucune tâche. La fonction `resolveExecutor` lit le choix global dans `process.executor` ou `executor.name`. Le simulateur refuse les réglages contradictoires, les exécuteurs par sélecteur et les options de file non couvertes comme `executor.submitRateLimit` pour SLURM.

Le simulateur vérifie que le choix correspond à `infrastructure.model` avant d’appeler le workflow. Une incompatibilité produit une erreur de simulation. Une fois la file sélectionnée, `RunResult.simulatedExecutor` vaut `slurm`. Les capacités `cpus` et `memory` forment une réserve commune à tous les processus, gérée par le même ordonnanceur que le poste local. Chaque processus admet la première tâche en attente qui tient dans cette réserve, dans la limite de `maxForks`. La fin d’une tâche libère ses ressources et réveille les processus qui attendent. Une demande supérieure à la capacité totale provoque une erreur de simulation.

Une tâche dure une seconde de jeu. Les instants simulés figurent dans `taskSchedules`, la trace v2 reste inchangée. Le test `queue-profile.test.ts` vérifie notamment 2 000 tâches de 2 CPU et 2 Go sur une réserve de 32 CPU et 32 Go. Les seize places disponibles permettent de terminer en 125 secondes simulées.

Ce modèle agrégé ignore les nœuds, les partitions, la charge des autres utilisateurs et les délais de soumission. Les valeurs de `task.queue` et de `task.time` restent consultables sans effet sur l’admission ou la durée. Les interruptions, les reprises et les services cloud restent hors du périmètre de 8.1.

### Reprise après une demande de mémoire insuffisante en 8.3

Dans une file SLURM simulée, `infrastructure.memory` fixe la capacité totale partagée. Le champ facultatif `infrastructure.minimumTaskMemory` fixe la mémoire dont chaque tâche a besoin pour terminer. C’est une règle du jeu. Sans ce champ, la file conserve le comportement de 8.1. Le minimum doit être positif et tenir dans la capacité totale.

Pour une file de 8 Go et un minimum de 6 Go, ces directives permettent une reprise.

```groovy
errorStrategy 'retry'
maxRetries 1
memory { 4.GB * task.attempt }
```

La première tentative réserve 4 Go. Après une seconde simulée, l’ordonnanceur constate le manque de mémoire et libère la réservation. Il conserve les entrées et `task.index`, remet la tâche dans la file et réévalue ses directives avec `task.attempt` égal à 2. La seconde tentative demande donc 8 Go et attend que toute la mémoire soit disponible. Une demande supérieure à la capacité totale échoue dès l’admission.

Dans ce modèle, seule la stratégie littérale `retry` permet une reprise avec `maxRetries` égal à 1 (sa valeur par défaut). Le simulateur relance une tâche après le manque de mémoire simulé ou un code de sortie explicitement non nul de la commande virtuelle. Il ne relance ni les constructions non prises en charge ni les erreurs de préparation ou de validation des sorties. Un second échec termine l’exécution. Le simulateur ne modélise ni les signaux du système, ni la pression mémoire réelle, ni les stratégies dynamiques de reprise.

Chaque tentative admise a son propre numéro dans `taskSchedules`. Les événements `start`, `error` et `finish` indiquent le temps simulé. Le champ `taskSettings` donne `attempt` et la mémoire demandée en octets. L’insuffisance simulée n’exécute aucune commande et ne produit aucun fichier, diagnostic de commande ou code de sortie. Seule la tentative réussie émet une valeur dans le flux. La trace v2 conserve son format et ses événements.

La [documentation Nextflow sur les directives dynamiques](https://docs.seqera.io/nextflow/process) décrit la réévaluation de la mémoire à chaque tentative. Après `pnpm build`, lance `node conformance/check-retry.ts` avec la version épinglée de Nextflow. Le [cas synthétique](../conformance/retry/main.nf) utilise l’exécuteur local et écrit une ligne de texte avant de sortir volontairement avec le code 42 à la première tentative. La sonde compare les demandes de 4 puis 8 Go, les tentatives, les codes de sortie, les contenus des deux répertoires de travail et la seule valeur publiée. Elle ne sature aucune mémoire et ne soumet aucune tâche à un cluster.

### Places dans la file en 8.4

Le réglage [`executor.queueSize`](https://docs.seqera.io/nextflow/reference/config/executor) plafonne le nombre de tâches que l’exécuteur prend en charge simultanément, tous processus confondus. La limite de la grille vaut 100 par défaut. Zéro retire ce plafond. Le simulateur accepte un entier de 0 à 2 147 483 647 sur SLURM. Une tâche doit aussi tenir dans les ressources disponibles et respecter `maxForks` pour son processus. La simulation agrégée ne distingue pas un travail soumis en attente d’un travail affecté à un nœud.

En 8.4, le centre autorise trois places. Six tâches d’une seconde sur six cœurs prennent deux secondes simulées avec trois places. Quatre places donnent le même temps mais dépassent le quota. Une demande de deux cœurs pourrait produire le même pic avec une file non bornée. Le contrôle vérifie donc à la fois le plafond explicite du profil et les événements de la simulation.

### Temps de calcul réservé en 8.5

Le centre attribue six secondes-cœur à l’équipe pour six prélèvements au pont des ateliers. Chaque tâche dure une seconde simulée et demande au moins 2 Go de mémoire. La mesure du temps écoulé va du départ à la dernière fin. Le coût additionne les réservations de toutes les tentatives, y compris celles qui échouent. Une seconde avec deux cœurs réservés coûte deux secondes-cœur. Les coûts simulés de cette mission sont indépendants des crédits de traitement de l’acte 5.

| Profil | Cœurs par tâche | Places | Durée simulée | Secondes-cœur |
| --- | ---: | ---: | ---: | ---: |
| `solo` | 1 | 1 | 6 s | 6 |
| `duo` | 2 | 3 | 2 s | 12 |
| `relay` | 1 | 3 | 2 s | 6 |

Les trois configurations de référence vivent dans `conformance/config/bridge-*`. Leurs valeurs résolues sont enregistrées par Nextflow. Le test du jeu rejoue chaque profil sur les six relevés avec vingt graines et compare les données au bilan. Les coûts et les durées relèvent uniquement du jeu.

### Cloud batch simulé (prévu)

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


## Vérifier les ressources du poste local

Après `pnpm build`, lancer manuellement `node conformance/check-resource-admission.ts` avec la version épinglée de Nextflow. Cette sonde donne au vrai exécuteur local les capacités du poste de référence via `executor.cpus` et `executor.memory`. Dans le jeu, c’est le niveau qui fournit ces capacités via `infrastructure`. La sonde ne vérifie pas la modification de la capacité du poste par le joueur.

Les cinq cas vérifient les refus CPU et mémoire, l’utilisation de la capacité exacte, le refus de la deuxième tâche sur un poste de huit CPU et une demande de 4,5 Go fixée par profil pour une tâche étiquetée. Le contrôle compare les fichiers effectivement produits et, en cas de refus, le message jusqu’à la cause.

Pour le seul cas `second`, Nextflow peut interrompre l’exécution avant que la première tâche écrive son fichier. La sonde accepte alors zéro fichier ou le seul fichier de la première tâche. Le simulateur écrit toujours ce fichier. Les deux doivent refuser la seconde tâche qui demande 10 CPU sur 8 ([ADR 0029](adr/0029-ordonnanceur-simule.md)).

Lorsqu’une tâche rend ses ressources, le simulateur réveille les processus dans l’ordre de leur inscription. Chacun parcourt ses entrées en attente et peut laisser passer une tâche qui tient dans les ressources libres. La graine départage les fins simultanées. Ce modèle ne garantit aucun ordre global d’arrivée. La seconde simulée par tâche est une convention de jeu. Les instants sont dans `taskSchedules`. Sans infrastructure, le mode historique garde son ordre et fonctionne sans horloge.
