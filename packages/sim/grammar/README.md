# grammar/

Copie **inchangée** de la grammaire officielle de Nextflow (`modules/nf-lang/src/main/antlr/ScriptLexer.g4` et `ScriptParser.g4`), au tag de la version épinglée dans `.nextflow-version` (actuellement v26.10.7). Licence Apache-2.0, voir `NOTICE` à la racine et l'en-tête des fichiers. Décision : ADR 0010.

Le code Java embarqué (actions, prédicats, membres) est réécrit en TypeScript par `scripts/generate-parser.ts`, qui lance ensuite `antlr-ng` et écrit `src/parser/generated/`. Ne jamais modifier ces fichiers à la main.

Monter la version de Nextflow :

```bash
tag=v$(cat .nextflow-version)
for f in ScriptLexer.g4 ScriptParser.g4; do
  curl -fsSL "https://raw.githubusercontent.com/nextflow-io/nextflow/$tag/modules/nf-lang/src/main/antlr/$f" -o packages/sim/grammar/$f
done
pnpm parser:generate
pnpm --filter @zeroemit/sim dsl:extract   # noms prédéfinis (channel, println, directives…) du même tag
bash conformance/parser/record.sh   # avec le nouveau Nextflow
pnpm test
```

Si le script de génération échoue, c'est que le code Java de la grammaire a changé : adapter les réécritures de `portAction` ou les membres recopiés dans le script.

Les contrôles faits après l'analyse sont des portages à la main (`src/ast/build.ts`, `src/check/scope.ts`) : à une montée de version, comparer les fichiers Java d'origine (cités en tête de chaque fichier) entre les deux tags, et rejouer le corpus.
