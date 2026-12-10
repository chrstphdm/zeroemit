---
version: 1
slug: "src-app-svelte"
primary_target: "src/App.svelte"
related_targets: []
---

# Surface: level screen (packages/game)

Scope: the browser game's level screen, desktop only. Visitor mode: Operate. Source of truth: docs/12-ecran-de-jeu.md (confirmed brief), ADR 0015 to 0018, mock-up docs/maquettes/ecran-flux.html. First slice: act 1 (Groovy, no channels, so no flow): departure band, editor, console, goal, hints, checks, success stamp; act rail with the act's level list; FR/EN toggle.

Audience and job: a beginner who knows bash, not Nextflow; writes real code, runs it, understands from the output and the tiles what went wrong. Constraints: WCAG 2.2 AA, colour never the only signal, keyboard complete, reduced motion, offline static site, simulator in a Web Worker.

Unresolved: flow view (act 2+), campaign screen, export/import (step 7).

## Direction contract

THESIS: The player's code is the hero and the plot's data sits beside it as real tiles; the screen refuses the IDE-with-tabbed-panes default (instructions tab, code tab, output tab) and the dark hacker console.

OWN-WORLD: Cool grey ground, white paper panels, an ink rail; one green action colour for Run and certified states; a hue per scale of the story on the act number; pollutant colours as thin bars with a pattern each. Jost for the interface voice, JetBrains Mono only for code, tile ids and numbers. Pill buttons, tile chips with a terrain tint and an ink outline, hairline separators, no cards inside cards.

STORY: The player reads the briefing, sees the plot's tiles, writes Groovy, runs with Ctrl+Enter, reads the console and the checks that say what is missing; each hint shows its cost before opening; success stamps the level "certifiée", then the story goes on and the next level opens.

FIRST VIEWPORT: 1440x900, light. Left: ink rail of acts (72px) and the act's level list (240px). Top: level number in mono in the act hue, the goal sentence, Hint pill with its cost, green Run pill with its shortcut at top right. Body: the editor fills the left 60%; the right column holds the departure band (tile chips) above the console and check results.

FORM: code-led build of the confirmed shape brief, position 1. seed:0d06ac8717351c4b. Signature interaction: a printed console line lights the tile chips it names. Motion grammar: console lines settle in; one authored moment, the "certifiée" stamp landing on success; reduced motion shows it without movement.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
