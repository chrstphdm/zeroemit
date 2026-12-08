# 0010 — Analyseur syntaxique : la grammaire ANTLR officielle de Nextflow, compilée en TypeScript

- Statut : proposé
- Date : 2026-12-08

## Contexte

Le simulateur doit analyser le code du joueur dans le navigateur, sans serveur, et ses erreurs doivent reprendre la forme de celles du vrai Nextflow (`CLAUDE.md`). Le critère de passage du jalon 0 exige des erreurs de syntaxe « correctement situées ». La conception prévoyait tree-sitter-nextflow, avec un parser maison en repli (`04-simulateur.md`).

Trois options ont été évaluées le 2026-12-08 sur un corpus commun (`conformance/parser/`), dont la vérité vient de `nextflow lint` 26.10.7 :

- **A** : [tree-sitter-nextflow](https://github.com/nextflow-io/tree-sitter-nextflow) v0.4.1 (MIT), compilé en WebAssembly, exécuté par `web-tree-sitter` 0.26 ;
- **B** : la [grammaire ANTLR officielle](https://github.com/nextflow-io/nextflow/tree/master/modules/nf-lang/src/main/antlr) de Nextflow (`ScriptLexer.g4`, `ScriptParser.g4`, Apache-2.0), compilée en TypeScript par `antlr-ng` 1.0 pour le runtime `antlr4ng` 3.0, avec un portage du code Java qu'elle embarque et de `DescriptiveErrorStrategy` ;
- **C** : un parser écrit à la main (descente récursive).

## Mesures

| | A : tree-sitter | B : ANTLR officielle |
| --- | --- | --- |
| Fichiers valides acceptés | 9 / 9 | 9 / 9 |
| Erreurs de syntaxe détectées | 10 / 10 | 10 / 10 |
| … sur la bonne ligne | 9 / 10 | 10 / 10 |
| … à la colonne exacte | 4 / 10 | 10 / 10 |
| … avec le message de Nextflow | 0 / 10 (aucun message) | 10 / 10 |
| Erreurs signalées après l'analyse (`for`, `while`, `import`, instructions au premier niveau, variable non définie) | 0 / 6 | 0 / 6 |
| Poids dans le navigateur (minifié, gzip) | ≈ 160 Ko (JS 19 + runtime WASM 80 + grammaire WASM 61) | ≈ 91 Ko (runtime + parser + stratégie) |
| Première analyse | ≈ 3 ms | 10 à 300 ms (construction des caches d'ANTLR) |
| Analyses suivantes | < 1 ms | 1 à 25 ms |
| Chargement | asynchrone (WASM) | synchrone, JavaScript pur |

Robustesse de B sur des entrées très cassées (chaîne interpolée ouverte, `workflow {` seul, opérande manquante, triple guillemet ouvert) : aucun plantage, mêmes positions et messages que Nextflow.

C n'a pas été prototypé : reproduire à la colonne près les erreurs d'un analyseur LL(*) généré par ANTLR avec un parser écrit à la main demanderait de réimplémenter sa stratégie de prédiction.

## Décision

**Option B.** Le simulateur analyse le code avec la grammaire ANTLR de Nextflow, prise au tag de la version épinglée dans `.nextflow-version`, compilée en TypeScript par `antlr-ng` et exécutée par `antlr4ng`.

- Les fichiers `.g4` de la version épinglée sont copiés dans le dépôt ; un script les adapte à TypeScript (en-tête, membres, une vingtaine d'actions et de prédicats Java réécrits) puis lance `antlr-ng`. Monter la version de Nextflow = recopier la grammaire, relancer le script, rejouer le corpus.
- Sont portés de Java : `DescriptiveErrorStrategy` (arrêt à la première erreur, messages `Unexpected input: …` et `Unexpected end of file …`), l'analyse en deux passes (SLL puis LL), et la ré-analyse d'une instruction qui ressemble à une déclaration `process` ou `workflow` (erreurs dans les sections d'un process).
- Les règles vérifiées par Nextflow **après** l'analyse (boucles, `import`, instructions mêlées aux déclarations, variables non définies, avertissements de dépréciation) sont implémentées par le simulateur sur l'arbre syntaxique, en reprenant les messages de `ScriptAstBuilder` et des visiteurs de Nextflow, et vérifiées contre le même corpus.
- `conformance/parser/` devient un test permanent : chaque fichier, ses diagnostics attendus (`expected.json`, enregistré par `record.sh` avec le vrai Nextflow), et le simulateur doit donner les mêmes.

## Conséquences

- Positions et messages identiques au vrai Nextflow pour les erreurs de syntaxe ; l'arbre suit les règles de la grammaire officielle, donc le portage des contrôles de `ScriptAstBuilder` est direct.
- Une nouvelle version de Nextflow peut changer la grammaire : le corpus le détecte.
- La première analyse peut prendre jusqu'à 300 ms : le jeu fera une analyse à vide au chargement (ou dans un Web Worker si besoin).
- Le code Java `Character.isJavaIdentifierStart/Part` est approché par des classes Unicode ; sans effet sur le code ASCII des niveaux.
- Licences : grammaire et code porté sous Apache-2.0 (Seqera Labs), avec une partie d'origine BSD (grammaire Java d'ANTLR) : les en-têtes sont conservés et un fichier `NOTICE` mentionne l'origine. `antlr4ng` est sous BSD-3-Clause, `antlr-ng` (outil de génération) sous MIT : compatibles avec Apache-2.0.
- Cas limites où le vrai Nextflow est incohérent (`}` seul : compilation en échec sans message ; `workflow }` : accepté) : non couverts par la conformité ; le simulateur peut y donner un message plus clair.

## Options écartées

- **A, tree-sitter-nextflow** : bonne couverture et très rapide, mais aucun message d'erreur, positions souvent décalées d'un ou plusieurs caractères, grammaire tenue à part de Nextflow (miroir de la grammaire ANTLR), aucun WASM publié (à compiler soi-même), et plus lourd. Reste un bon choix pour la coloration syntaxique dans l'éditeur si CodeMirror en a besoin.
- **C, parser maison** : plus de travail, et des erreurs qui ne coïncideraient pas avec celles de Nextflow.
