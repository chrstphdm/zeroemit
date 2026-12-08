# STATUS — journal d'avancement

À lire en début de session, à compléter en fin de session (entrée la plus récente en haut).

## État actuel

- **Phase** : conception terminée, aucun code.
- **Jalon en cours** : jalon 0 (pas commencé).
- **Décidé** : architecture hybride (0001), syntaxe stricte (0002), inspiration sans copie (0005), univers carte en tuiles (0006), nom Zero Emit (0007), classement sans serveur (0008).
- **En attente** : framework du jeu (ADR 0003), licences (ADR 0004), disponibilité GitHub et domaine du nom, mode de soumission au classement.

## Prochaine étape

Jalon 0, dans cet ordre :

1. Monorepo pnpm + TypeScript strict + vitest + GitHub Actions.
2. Devcontainer (Java, Nextflow épinglé ≥ 26.04, nf-test, Docker, Node, pnpm) et `.nextflow-version`.
3. Vérifier que `levels/examples/04-join-terrain.yaml` passe `nextflow lint` (starter et solution) et que sa solution produit bien les lignes attendues avec le vrai Nextflow (après écriture des tuiles dans `map/tiles/`). **Jamais vérifié à ce jour** : corriger l'exemple si besoin.
4. `packages/levels` + `schemas/level.schema.json`.
5. Évaluer tree-sitter-nextflow, écrire l'ADR « analyseur syntaxique ».
6. Simulateur minimal et premier cas de conformité.

## Journal

### 2026-12-08 — Univers, nom et classement

- Projet renommé de « nf-quest » en **Zero Emit** (`zeroemit`).
- Univers décidé : une carte en tuiles à dépolluer ; chaque concept Nextflow naît d'un problème sur la carte ; progression par passage à l'échelle ; aucune biologie requise.
- Glossaire des polluants, stations et terrains dans `02-univers.md`.
- Simulateur : relevés JSON de tuiles, stations virtuelles déterministes, quatre scores (dépollution, durée, coût, résidus).
- Classement sans serveur par rejeu sur variantes cachées (`11-classement.md`).
- Inspirations complétées : Terra Nil (voisin thématique à ne pas imiter), Oxygen Not Included (traitements en chaîne), pipelain.
- Exemple de niveau remplacé : `levels/examples/04-join-terrain.yaml`.

### 2026-12-08 — Conception initiale

- Rédaction des documents de conception, des ADR 0001 à 0005 et de `CLAUDE.md`.
- Périmètre étendu à Groovy utile, au HPC (SLURM) et au cloud, avec scores d'optimisation façon Zachtronics.
