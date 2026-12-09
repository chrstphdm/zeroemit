# 0003 — TypeScript et monorepo pnpm

- Statut : proposé
- Date : 2026-12-08 (framework du jeu précisé le 2026-12-09)

## Contexte

Trois livrables partagent beaucoup de logique : le simulateur, le jeu navigateur et la CLI locale (lecture des niveaux, vérifications, messages).

## Décision

- TypeScript strict pour tout le code.
- Monorepo pnpm : `packages/levels`, `packages/sim`, `packages/game`, `packages/cli`, plus `conformance/`.
- `packages/sim` sans dépendance au DOM.
- Jeu : Vite + **Svelte 5**, site statique.
  - L'éditeur est CodeMirror 6, piloté directement (il ne dépend d'aucun framework) ; le simulateur tourne dans un Web Worker, hors du fil de l'interface.
  - La carte est en SVG ou Canvas, piloté par l'état ; pas de moteur de jeu.

## Conséquences

- Un seul langage, un seul outil de test (vitest).
- La CLI nécessite Node (présent dans le devcontainer, `npx` pour les autres).
- Svelte signale à la compilation les problèmes d'accessibilité courants (attributs ARIA, éléments interactifs sans clavier, images sans texte) : un premier filet pour la cible WCAG 2.2 AA de `PRODUCT.md`. Il ne remplace pas l'audit.
- Les transitions et animations intégrées à Svelte servent la carte animée sans bibliothèque de plus ; elles doivent respecter `prefers-reduced-motion`.
- Les contributeurs habitués à React devront apprendre la syntaxe de Svelte (runes).

## Options écartées

- Preact : API de React, familière à plus de contributeurs, et runtime aussi léger. Mais ni contrôle d'accessibilité à la compilation sans outil de plus (un linter JSX), ni transitions intégrées.
- React : runtime plus lourd pour un site statique qui doit marcher hors ligne, sans gain par rapport à Preact.
- Pas de framework (DOM à la main) : le moins de dépendances, mais l'état du jeu (niveau, éditeur, console, carte, progression) deviendrait vite difficile à tenir cohérent.
- CLI en Python : plus familière aux bio-informaticiens, mais dupliquerait la lecture des niveaux et les vérifications.
