# 0003 — TypeScript et monorepo pnpm

- Statut : proposé
- Date : 2026-12-08

## Contexte

Trois livrables partagent beaucoup de logique : le simulateur, le jeu navigateur et la CLI locale (lecture des niveaux, vérifications, messages).

## Décision

- TypeScript strict pour tout le code.
- Monorepo pnpm : `packages/levels`, `packages/sim`, `packages/game`, `packages/cli`, plus `conformance/`.
- `packages/sim` sans dépendance au DOM.
- Jeu : Vite + Svelte (à confirmer ; alternative Preact).

## Conséquences

- Un seul langage, un seul outil de test (vitest).
- La CLI nécessite Node (présent dans le devcontainer, `npx` pour les autres).

## Options écartées

- CLI en Python : plus familière aux bio-informaticiens, mais dupliquerait la lecture des niveaux et les vérifications.
