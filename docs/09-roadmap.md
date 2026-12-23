# 09 — Feuille de route

Ordre choisi : d'abord valider la pièce risquée (le simulateur), puis livrer ce qui sert tout de suite (le mode local), puis le gros du jeu navigateur, puis la compétition. Aucune date n'est fixée.

Chaque jalon se termine par une mise à jour de `docs/STATUS.md` et, si besoin, un ADR.

## Jalon 0 — Fondations et preuve de faisabilité

- Monorepo pnpm, TypeScript strict, vitest, intégration continue GitHub Actions.
- Devcontainer avec Nextflow épinglé (`.nextflow-version`), nf-test, Apptainer ([ADR 0034](adr/0034-apptainer.md)).
- `packages/levels` : types, lecture YAML, écriture des tuiles de la carte, **schéma JSON figé** à partir de `levels/examples/`.
- Évaluation de tree-sitter-nextflow (couverture, erreurs, poids) → ADR « analyseur syntaxique ».
- `packages/sim` minimal : `channel.of`, `channel.fromPath`, `splitCsv`, `map`, `filter`, `join`, `view`, closures et chaînes interpolées.
- Harnais de conformité : un cas lancé dans le simulateur et dans le vrai Nextflow, sorties comparées.

**Critère de passage** : le niveau d'exemple `04-join-terrain` passe la conformité ; les erreurs de syntaxe sont correctement situées.

## Jalon 1 — Mode local

- CLI `zeroemit` : `init`, `watch`, `hint`, `reset`, `list`, `doctor`, `--pack`.
- Stations en scripts (`conformance/stations/`), utilisables par le vrai Nextflow.
- Actes 6 et 7 complets (niveaux, tests nf-test, cartes).

**Critère de passage** : un débutant termine l'acte 6 dans Codespaces sans aide extérieure.

## Jalon 2 — Jeu navigateur, actes 1 à 3

- Interface : éditeur, console, **carte en tuiles animée**, flux, indices, progression locale, export et import.
- Direction artistique (tableau de bord de données, palette accessible ; voir `02-univers.md`), avec le skill `impeccable` :
  1. `/impeccable shape` sur l'écran principal (éditeur, console et carte côte à côte), avant tout code d'interface ;
  2. écrire `DESIGN.md` (le monde visuel) à partir de ce premier écran ;
  3. `/impeccable audit` (accessibilité WCAG 2.2 AA, voir `PRODUCT.md`) puis `/impeccable polish` avant la fin du jalon.
- Simulateur : Groovy utile, fabriques de channels, opérateurs de l'acte 3.
- Actes 1, 2, 3.

**Critère de passage** : conformité verte sur tous les niveaux ; retours d'un testeur débutant intégrés ; un non-biologiste termine l'acte 3 sans aide.

## Jalon 3 — Actes 4 et 5

- Process, stations virtuelles, mini-shell, `work/` simulé, cache et `-resume`, modules, sous-workflows, publication.
- Scores (quatre axes) et histogrammes à partir de solutions de référence.

**Critère de passage** : conformité verte ; un testeur passe de l'acte 5 à l'acte 6 sans surprise (ce qu'il voit en local correspond au simulateur).

## Jalon 4 — HPC et cloud

- Ordonnanceur à événements discrets ; modèles local, SLURM et cloud batch.
- Actes 8 et 9 ; cluster SLURM en conteneurs pour le bonus.

**Critère de passage** : chaque niveau « optimise » a au moins trois solutions de référence qui se placent différemment sur l'histogramme.

## Jalon 5 — Classement

- Générateur de variantes de carte ; carte de la semaine.
- Soumission (formulaire d'issue ou pull request), GitHub Action de rejeu, JSON publié sur GitHub Pages, affichage dans le jeu (`11-classement.md`).

**Critère de passage** : une solution qui écrit ses résultats en dur est rejetée ; une vraie solution obtient le même score dans le jeu et dans le classement (à la variante près).

## Jalon 6 — Version publique 1.0

- Acte 10 et dénouement ; textes d'histoire relus ; traductions anglaises complètes.
- `CONTRIBUTING.md`, `CREDITS.md`, licences.
- Annonce : forum de la communauté Seqera, Slack nf-core, et communautés hors bio-informatique (ingénierie des données, calcul scientifique).

## Hors de ce dépôt

- Pack privé d'équipe (template interne) : dépôt séparé, mode local, après le jalon 1.
