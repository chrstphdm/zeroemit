# Contribuer à Zero Emit

## Signaler une difficulté

Cherche d’abord le problème dans les [issues](https://github.com/chrstphdm/zeroemit/issues). Pour reproduire un blocage, indique le niveau, la langue, les étapes, le résultat attendu et ce que tu as obtenu. Dans le navigateur, donne sa version et copie le numéro du jeu et le commit affichés près de **FR / EN**. En local, précise le système et le résultat de `doctor`. Retire les secrets, les chemins personnels et les données privées des exemples et captures.

## Préparer une modification

Consulte le [journal](docs/STATUS.md), le [jalon en cours](docs/09-roadmap.md), les [décisions d’architecture](docs/adr/) et les échanges sur l’issue et les PR liées. Annonce le périmètre sur l’issue pour éviter de refaire un travail en cours. Garde un objectif par branche et par PR. Les agents suivent aussi [AGENTS.md](AGENTS.md) et [CLAUDE.md](CLAUDE.md).

Suis [l’installation du README](README.md) puis lance le jeu avec `pnpm --filter @zeroemit/game dev`. Le code et ses commentaires sont en anglais, la documentation en français et les textes destinés aux joueurs en français et en anglais.

| Où intervenir | Repère |
| --- | --- |
| Récit et exercices | [Niveaux YAML](levels/), [manifeste](levels/pack.yaml) et [schéma](schemas/level.schema.json) |
| Lecture, validation et données de carte | [packages/levels](packages/levels/) |
| Langage Nextflow et traces d’exécution | [packages/sim](packages/sim/) et [cas de conformité](conformance/) |
| Traitements des polluants | [packages/stations](packages/stations/) |
| Éditeur, carte et flux | [packages/game](packages/game/) et [textes d’interface](packages/game/src/lib/i18n.ts) |
| Exercices sur disque et exécution native | [packages/cli](packages/cli/) |

L’[ADR 0022](docs/adr/0022-architectural-boundaries.md) sépare les moteurs du jeu. Garde les règles de dépollution dans les stations et les niveaux. Le simulateur reste indépendant du navigateur et du métier du jeu. Pour l’interface, lis [PRODUCT.md](PRODUCT.md) et [DESIGN.md](DESIGN.md) et suis le processus de conception de [CLAUDE.md](CLAUDE.md).

## Écrire un niveau

1. Pars d’un exemple jouable, comme [La fiche du dépôt](levels/act-01-read-the-map/01-a-tile-reading.yaml) ou [le premier exercice local](levels/act-06-in-the-field/01-first-real-run.yaml). Choisis un identifiant unique et une position libre dans l’acte. Respecte le [format de niveau](docs/07-format-niveau.md).
2. Donne au joueur une tâche qu’il peut vérifier sur une petite carte de données fictives. Écris le titre, le récit, l’objectif et les trois indices dans les deux langues. Garde le même code et les mêmes sorties vérifiées dans les deux versions.
3. Vérifie que le code de départ laisse le problème à résoudre et que la solution passe les contrôles. Un débrief facultatif peut expliquer ce que le résultat révèle. Le prologue et les écrans d’acte vont dans [pack.yaml](levels/pack.yaml). Les autres fichiers YAML des dossiers d’acte sont lus comme des niveaux.
4. Si tu modifies le format, régénère le schéma avec `pnpm schema:write` et relis le diff. Pour toute nouvelle ressource, précise la source, la licence et les modifications dans les [crédits](CREDITS.md). Conserve les notices et distingue les droits sur le contenu de ceux sur le code.

## Vérifier son travail

Depuis la racine, exécute les contrôles communs avec la version de pnpm du dépôt.

```sh
pnpm architecture:check
pnpm typecheck
pnpm test
pnpm --filter @zeroemit/game check
pnpm build
```

- **Interface** — Vérifie la mission dans les deux langues sur ordinateur, notamment la place laissée à l’éditeur, la lecture du flux et la navigation au clavier.
- **Mode local** — Avec les outils du [conteneur de développement](.devcontainer/), `pnpm levels:check-local` lance les exercices avec Nextflow et nf-test. Les exercices 7.1 et 7.2 demandent [Apptainer sous Linux](docs/05-mode-local.md#kit-apptainer). Un contrôle sans Apptainer les signale comme ignorés en local et échoue en CI.
- **Simulateur** — Toute extension du périmètre Nextflow demande une décision explicite. Pour un comportement pris en charge, documente la référence officielle et ajoute un cas de conformité. Les tests ordinaires relisent des résultats enregistrés. Pour les refaire avec la [version épinglée](.nextflow-version), lance `NXF_AGENT_MODE=false pnpm conformance:record`. Cette commande réécrit les résultats de référence. Examine leurs différences et relance les tests.

## Proposer une PR

Lie la PR à l’issue. Décris ce qui change, les tests exécutés et leurs résultats, les contrôles omis et les limites connues. Mets à jour le [journal](docs/STATUS.md) et les documents touchés. Pour une décision structurante, ajoute un [ADR](docs/adr/).

Rédige le titre de la PR et les sujets des commits en anglais selon les [Conventional Commits du dépôt](docs/RELEASING.md), par exemple `fix(levels): clarify the first depot reading`. Les nouveautés ciblent `main`. Le numéro de version et le journal des versions sont gérés par Release Please. Toute fusion ou publication requiert l’accord du propriétaire.
