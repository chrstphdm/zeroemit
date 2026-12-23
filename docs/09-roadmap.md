# 09 — Feuille de route

Ordre choisi : d'abord valider la pièce risquée (le simulateur), puis livrer ce qui sert tout de suite (le mode local), puis le gros du jeu navigateur, puis la compétition. Aucune date n'est fixée.

Chaque jalon se termine par une mise à jour de `docs/STATUS.md` et, si besoin, un ADR.

## Chantiers vers la v1 au 23 décembre 2026

Le [suivi séquentiel](suivi-v1.md) fixe le point de reprise, les critères de sortie et le journal des preuves. Mettre à jour les états dans ce seul document. Les cinq priorités ci-dessous en donnent la vue d’ensemble.

Le développement local contient 51 missions, dont 37 dans le navigateur et 14 avec Nextflow. L’ordre ci-dessous distingue les travaux de stabilisation des choix de diffusion. Les jalons historiques détaillent les objectifs initiaux.

| Ordre proposé | Chantier | Critère pour le terminer |
| --- | --- | --- |
| 1 | Réunir le simulateur et les rendus avec la campagne | Reprendre les correctifs locaux des PR [198](https://github.com/chrstphdm/zeroemit/pull/198), [199](https://github.com/chrstphdm/zeroemit/pull/199) et [200](https://github.com/chrstphdm/zeroemit/pull/200). Traiter les conflits de 198 et de la [bêta HD 197](https://github.com/chrstphdm/zeroemit/pull/197) sur leurs bases respectives. Vérifier la même révision du jeu, du Flux et de la carte. |
| 2 | Valider le parcours sur le poste du joueur | Exécuter la [recette](recette-v1.md) sur la version intégrée. Tester l’acte 6 en local et les kits Apptainer sur Linux AMD64. Vérifier la reprise d’une ancienne progression. |
| 3 | Faire jouer des débutants et corriger les blocages | Observer la fin de l’acte 3, la transition 5 → 6 et les passages 6.6 → 6.7 → 7.1 puis 8 → 10. Vérifier la lecture du Flux, la distinction des dossiers, les priorités d’intervention et la conclusion. Reprendre textes et interface en français et anglais selon les observations. |
| 4 | Finaliser la compétition si elle accompagne la sortie | Le [rejeu local](11-classement.md) couvre 4.8. Vérifier l’isolation sous Linux, la résistance aux réponses fixes et la concordance des scores. Définir les défis retenus. Le formulaire GitHub, le rejeu automatique et la publication du classement restent inactifs jusqu’à autorisation. |
| 5 | Préparer la livraison | Figer le périmètre, vérifier crédits et licences, produire et essayer une archive de bêta privée. À cette occasion, tester l’acte 6 dans Codespaces et vérifier si l’hôte accepte les conteneurs imbriqués avant de préparer la version candidate. Suivre la [procédure de livraison](RELEASING.md) pour les validations avant publication. |

**Périmètre à décider.** Le cloud est reporté. Le parcours actuel passe de 8.5 à 10.1 puis 10.3. Une v1 couvrant les dix actes suppose de rouvrir l’acte 9 et la mission 10.2. L’exercice SLURM réel 8.6 est un bonus indépendant. Le kit SIF ne fournit pas d’ordonnanceur.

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
