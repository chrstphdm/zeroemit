# 09 — Feuille de route

Ordre choisi : d'abord valider la pièce risquée (le simulateur), puis livrer ce qui sert tout de suite (le mode local), puis le gros du jeu navigateur. Aucune date n'est fixée.

Chaque jalon se termine par une mise à jour de `docs/STATUS.md` et, si besoin, un ADR.

## Jalon 0 — Fondations et preuve de faisabilité

- Monorepo pnpm, TypeScript strict, vitest, intégration continue GitHub Actions.
- Devcontainer avec Nextflow épinglé (`.nextflow-version`), nf-test, Docker.
- `packages/levels` : types, lecture YAML, **schéma JSON figé** à partir de `levels/examples/`.
- Évaluation de tree-sitter-nextflow (couverture, erreurs, poids) → ADR « analyseur syntaxique ».
- `packages/sim` minimal : `channel.of`, `map`, `filter`, `view`, closures et chaînes interpolées.
- Harnais de conformité : un cas lancé dans le simulateur et dans le vrai Nextflow, sorties comparées.

**Critère de passage** : le niveau d'exemple `05-join-pairs` (ou une version réduite) passe la conformité ; les erreurs de syntaxe sont correctement situées.

## Jalon 1 — Mode local

- CLI `nf-quest` : `init`, `watch`, `hint`, `reset`, `list`, `doctor`, `--pack`.
- Actes 6 et 7 complets (niveaux, tests nf-test, données).

**Critère de passage** : un débutant termine l'acte 6 dans Codespaces sans aide extérieure.

## Jalon 2 — Jeu navigateur, actes 1 à 3

- Interface : éditeur, console, visualisation des channels, indices, progression locale, export et import.
- Simulateur : Groovy utile, fabriques de channels, opérateurs de l'acte 3.
- Actes 1, 2, 3.

**Critère de passage** : conformité verte sur tous les niveaux ; retours d'un testeur débutant intégrés.

## Jalon 3 — Actes 4 et 5

- Process, outils virtuels, mini-shell, `work/` simulé, cache et `-resume`, modules, sous-workflows, publication.

**Critère de passage** : conformité verte ; un testeur passe de l'acte 5 à l'acte 6 sans surprise (ce qu'il voit en local correspond au simulateur).

## Jalon 4 — HPC et cloud

- Ordonnanceur à événements discrets ; modèles local, SLURM et cloud batch ; scores et histogrammes.
- Actes 8 et 9 ; cluster SLURM en conteneurs pour le bonus.

**Critère de passage** : chaque niveau « optimise » a au moins trois solutions de référence qui se placent différemment sur l'histogramme.

## Jalon 5 — Univers, finitions et version publique 1.0

- Univers choisi (ADR), textes d'histoire, direction artistique, nom définitif.
- Acte 10 ; traductions anglaises complètes ; `CONTRIBUTING.md`, `CREDITS.md`, licences.
- Annonce : forum de la communauté Seqera, Slack nf-core.

> L'univers peut être choisi plus tôt (idéalement avant le jalon 2) ; ce jalon est seulement la date limite.

## Hors de ce dépôt

- Pack privé d'équipe (template interne) : dépôt séparé, mode local, après le jalon 1.
