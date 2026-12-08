# STATUS — journal d'avancement

À lire en début de session, à compléter en fin de session (entrée la plus récente en haut).

## État actuel

- **Phase** : conception terminée, aucun code.
- **Jalon en cours** : jalon 0 (pas commencé).
- **Décisions en attente** : univers et nom (`02-univers.md`), framework du jeu (ADR 0003), licences (ADR 0004).

## Prochaine étape

Jalon 0, dans cet ordre :

1. Monorepo pnpm + TypeScript strict + vitest + GitHub Actions.
2. Devcontainer (Java, Nextflow épinglé ≥ 26.04, nf-test, Docker, Node, pnpm) et `.nextflow-version`.
3. Vérifier que `levels/examples/05-join-pairs.yaml` passe `nextflow lint` (starter et solution) et que sa solution produit bien les lignes attendues avec le vrai Nextflow. Corriger l'exemple si besoin.
4. `packages/levels` + `schemas/level.schema.json`.
5. Évaluer tree-sitter-nextflow, écrire l'ADR « analyseur syntaxique ».
6. Simulateur minimal et premier cas de conformité.

## Journal

### 2026-12-08 — Conception

- Rédaction des documents de conception, des ADR 0001 à 0005 et de `CLAUDE.md`.
- Périmètre étendu à Groovy utile, au HPC (SLURM) et au cloud, avec scores d'optimisation façon Zachtronics.
- Cinq propositions d'univers ; deux recommandées (Port franc, Abysses) et une hybridation possible.
