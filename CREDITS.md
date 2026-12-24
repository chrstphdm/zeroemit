# Crédits de Zero Emit

Zero Emit est un projet indépendant des [contributeurs et contributrices de Zero Emit](https://github.com/chrstphdm/zeroemit/graphs/contributors). Le [dépôt source](https://github.com/chrstphdm/zeroemit) contient les niveaux, le simulateur, les outils et le jeu.

## Réutiliser le code et les niveaux

- **Code** — Copyright 2026 the Zero Emit contributors. La [licence Apache 2.0](LICENSE) couvre aussi le code Nextflow de départ, les solutions et les tests nf-test, même intégrés aux fichiers YAML. Les [notices](NOTICE) identifient les parties adaptées de Nextflow.
- **Contenu du jeu** — Sauf mention particulière, les textes et données des niveaux et les illustrations du jeu sont sous [Creative Commons Attribution 4.0 International](LICENSE-CONTENT). Pour une adaptation, cite les auteurs et la source, indique la licence et précise tes changements.

Voici un exemple de crédit pour un niveau adapté.

> « La fiche du dépôt », d’après [Zero Emit](https://github.com/chrstphdm/zeroemit), par les contributeurs et contributrices de Zero Emit, sous [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Carte réduite et consigne traduite en espagnol.

## Nextflow et grammaire

Zero Emit utilise la grammaire de [Nextflow](https://github.com/nextflow-io/nextflow) et adapte en TypeScript une partie de son analyseur et de ses vérifications. Copyright 2024–2025 Seqera Labs, Apache 2.0. Les fichiers `ScriptLexer.g4` et `ScriptParser.g4` conservent les mentions de la grammaire Java ANTLR 4 de Terence Parr et Sam Harwell (2013, BSD) et des modifications de la communauté Apache Groovy (Apache 2.0). Le fichier [NOTICE](NOTICE) détaille les sources et les adaptations.

Le projet n’est affilié ni à Seqera ni à l’équipe de Nextflow.

## Récit et illustrations

Rachel et Charles sont des personnages de fiction. Leurs prénoms rendent hommage à Rachel Carson et à Charles Darwin. Les relevés, les priorités d’intervention et les rendements des stations sont des données de jeu.

Les deux vues du PC de l’association, `workshop.png` et `dispatched.png`, sont des décors originaux en pixels réalisés avec le script du jeu `packages/game/art/workshop.mjs`. L’illustration de la rivière (`river.svg`), la première tuile (`FirstTile.svelte`) et les pictogrammes de l’interface (`Icon.svelte`) sont dessinés en SVG dans le dépôt. Les panoramas de la vallée, du poste de relevés et du tamis (`valley.webp`, `survey.webp`, `sieve.webp`) ont été générés avec OpenAI ImageGen le 23 décembre 2026, puis convertis en WebP. La note `packages/game/src/art/README.md` documente leur provenance et les références techniques de l’EPA et de la NOAA qui ont servi au récit.

Les scènes du quai et du drone sont dessinées par le script `packages/game/art/jetty.mjs`. Il produit le pont (`jetty.png`), le drone à l’arrêt et en marche (`moored.png` et `skimming.png`), la botte sous le saule (`willow.png`) et les deux portoirs de flacons (`survey-racks.png`). Ces dessins et ceux de l’atelier utilisent le même code de tracé et d’encodage PNG, `packages/game/art/canvas.mjs`.

Dans la version HD, les scripts de Zero Emit dessinent les terrains et assemblent les tuiles. Les matières et objets proviennent de deux planches générées pour Zero Emit, puis découpées et nettoyées. Les notes sur les [seize motifs de base](https://github.com/chrstphdm/zeroemit/blob/dde83f0b68873242ec753cd41af91ae57e7fd950/docs/disgusting-v2.md) et les [huit objets supplémentaires](https://github.com/chrstphdm/zeroemit/blob/dde83f0b68873242ec753cd41af91ae57e7fd950/docs/disgusting-extra.md) identifient les deux PNG sources et leurs empreintes. Le fichier `THIRD-PARTY-NOTICES.txt` de la version compilée indique les révisions des sources graphiques, les empreintes des six planches et les notices de BiomeRenderer et FlowRenderer. Le manifeste de construction reprend les quatre révisions.

## Musique

Les [six thèmes des actes](packages/game/src/music/) ont été générés pour Zero Emit avec OpenAI Sound le 24 décembre 2026. Chaque boucle a été découpée et raccordée à partir de sa propre prise. Le mixage vise environ −19,5 LUFS par morceau. Les fichiers MP3 sont embarqués pour le jeu hors ligne et relèvent de la licence du contenu du jeu.

## Inspirations

Les missions courtes doivent beaucoup à [Gitvana](https://gitvana.pixari.dev/), les indices dans les relevés à [SQL Murder Mystery](https://mystery.knightlab.com/) du Knight Lab et les exercices de dépannage à [SadServers](https://sadservers.com/). La vérification à chaque sauvegarde s’inspire de Rustlings. Les jeux de Zachtronics ont inspiré les critères d’optimisation et les chaînes de production de Factorio, la lecture des flux. Le document `docs/01-inspirations.md` détaille ces emprunts de mécaniques.

## Typographie

Les trois familles sont fournies par [Fontsource](https://fontsource.org/) sous **SIL Open Font License 1.1**. Le jeu sert les fichiers depuis sa propre installation.

| Famille | Titulaires indiqués dans la licence | Paquet |
| --- | --- | --- |
| [Jost](https://github.com/indestructible-type/Jost) | Copyright 2020 The Jost Project Authors | `@fontsource-variable/jost` |
| [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono) | Copyright 2020 The JetBrains Mono Project Authors | `@fontsource/jetbrains-mono` |
| [Silkscreen](https://github.com/googlefonts/silkscreen) | Copyright 2001 The Silkscreen Project Authors | `@fontsource/silkscreen` |

## Bibliothèques

Le jeu utilise notamment Svelte pour l’interface, CodeMirror et Lezer pour l’éditeur (MIT), et antlr4ng pour exécuter l’analyseur (BSD-3-Clause). Chaque bibliothèque conserve sa propre licence. Le fichier `pnpm-lock.yaml` fixe les versions du jeu. Les moteurs graphiques ont leurs propres dépendances, inventoriées à partir des fichiers compilés dans les notices et le SBOM. L’archive de distribution regroupe les textes des licences des bibliothèques et des polices dans `licenses/`.
