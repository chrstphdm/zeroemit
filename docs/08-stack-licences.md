# 08 — Stack, arborescence et licences

## Stack

Tout est en TypeScript, dans un monorepo pnpm. Le simulateur, la CLI et le jeu partagent le format de niveau, les vérifications et les messages.

| Brique | Choix proposé | Raison |
| --- | --- | --- |
| Monorepo | pnpm workspaces | Simple, rapide, bien outillé |
| Jeu navigateur | Vite + Svelte, site statique sur GitHub Pages, hors ligne (PWA) | Léger, aucun serveur ; Svelte 5 (ADR 0003) |
| Éditeur | CodeMirror 6 | Coloration, diagnostics soulignés, extensible |
| Analyse syntaxique | Grammaire ANTLR officielle de Nextflow, compilée en TypeScript (`antlr-ng`, runtime `antlr4ng`) | Mêmes positions et messages d'erreur que Nextflow, ≈ 91 Ko gzip (ADR 0010) |
| Visualisation | SVG ou Canvas piloté par le modèle : carte en tuiles animée, flux, DAG, file SLURM, histogrammes | Pas de moteur de jeu lourd |
| Classement | GitHub Actions (rejeu dans Node) + GitHub Pages (JSON statique) | Aucun serveur (ADR 0008) |
| Tests | vitest ; conformité via scripts Node qui lancent le vrai Nextflow | Un seul outil de test |
| CLI | Node, distribuée par `npx` | Aucune installation globale |
| Environnement | Devcontainer : Java, Nextflow épinglé, nf-test, Node, pnpm, Apptainer | Les exercices SIF demandent un hôte Linux compatible |

## Arborescence cible

```
.
├── CLAUDE.md
├── README.md
├── .devcontainer/
├── .nextflow-version          # version de Nextflow épinglée
├── docs/
├── levels/                    # un YAML par niveau
├── schemas/level.schema.json
├── packages/
│   ├── levels/                # lecture, validation et types des niveaux
│   ├── stations/              # stations de traitement (ADR 0011) : cœur treat() et commande station
│   ├── sim/                   # simulateur (sans DOM)
│   │   ├── grammar/           # grammaire ANTLR de Nextflow, copie inchangée
│   │   ├── src/parser/        # analyseur généré (generated/) et stratégie d'erreur
│   │   ├── src/ast/, src/check/  # AST et contrôles après l'analyse (lintScript)
│   │   └── src/runtime/       # interpréteur, channels, opérateurs, fichiers virtuels (run)
│   ├── game/                  # jeu navigateur
│   └── cli/                   # mode local
├── conformance/
│   ├── parser/                # corpus de l'analyseur : diagnostics de nextflow lint
│   ├── cases/                 # cas simulateur contre vrai Nextflow (main.nf et ses fichiers)
│   ├── record-runs.ts         # lance le vrai Nextflow sur les cas et les niveaux
│   ├── runs.json              # sorties enregistrées, rejouées par le simulateur (pnpm test)
│   └── stations/              # équivalents réels des stations virtuelles
├── leaderboard/               # rejeu des soumissions, génération du classement
├── .github/workflows/         # CI, conformité, classement
└── local-cluster/             # bonus SLURM à définir
```

## Licences et propriété intellectuelle

Décidé (ADR 0004) :

- **code** sous Apache-2.0, la licence de Nextflow lui-même ;
- **contenu des niveaux** (textes, données, illustrations) sous CC BY 4.0, pour que d'autres formations puissent le reprendre ; le **code Nextflow des niveaux** (code de départ, solutions, tests) reste sous Apache-2.0 ;
- **la formation officielle Nextflow** est sous CC BY-NC-SA : incompatible avec CC BY 4.0, donc on y renvoie par lien sans jamais en recopier le texte ;
- **Gitvana** est sous licence MIT ; on n'en reprend aucune expression (voir `01-inspirations.md`) ;
- **la grammaire de Nextflow** (Apache-2.0, Seqera Labs, avec une part d'origine BSD) est copiée dans `packages/sim/grammar/` et compilée en TypeScript (ADR 0010) : en-têtes conservés, origine indiquée dans `NOTICE` à la racine ; `antlr4ng` (runtime, BSD-3-Clause) et `antlr-ng` (générateur, MIT) sont compatibles ;
- [Apptainer](https://github.com/apptainer/apptainer) est installé séparément sur Linux pour les kits SIF. Le jeu ne distribue pas son exécutable.
- **le nom** « Zero Emit » n'utilise pas la marque Nextflow ; le README indique que le projet n'est pas affilié à Seqera ;
- graphismes et sons : créés pour le projet ou sous licence libre compatible, crédités dans `CREDITS.md`.

## Contributions

- `CONTRIBUTING.md` (à écrire avant la version publique) : comment écrire un niveau, le valider localement, le traduire.
- Modèle de niveau, schéma, et commande `pnpm lint:levels`.
- Traductions : champs `fr`/`en` de chaque niveau et fichier de chaînes pour l'interface.
