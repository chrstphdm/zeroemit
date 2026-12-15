---
version: 1
slug: "src-app-svelte"
primary_target: "src/App.svelte"
related_targets: []
---

# Surface: level screen (packages/game)

Scope: the browser game's level screen, desktop only. Visitor mode: Operate. Source of truth: docs/12-ecran-de-jeu.md (confirmed brief), ADR 0015 to 0018, mock-up docs/maquettes/ecran-flux.html. First slice: act 1 (Groovy, no channels, so no flow): departure band, editor, console, goal, hints, checks, success stamp; act rail with the act's level list; FR/EN toggle.

Audience and job: a beginner who knows bash, not Nextflow; writes real code, runs it, understands from the output and the tiles what went wrong. Constraints: WCAG 2.2 AA, colour never the only signal, keyboard complete, reduced motion, offline static site, simulator in a Web Worker.

Second slice (step 4b): the Flow band, above the editor in the left column, shown as soon as the code wires a channel. Before a run it draws the plan (from a silent run after each clean lint); after a run it replays the simulator's trace (ADR 0016) and takes about 64 % of the column and more width. Stations: a round station with a geometric sign per operator, its name and call above it, a click leads to the code. Tokens: copies of the values (tile reading with terrain tint and pollution bar, card for a CSV row, hooked segments for a tuple, document for another file, pill for a value), queued along the links, waiting in a column under `join`, dropped into the station's column with a dashed stub, piled at the end of a line nobody reads. Controls: play/pause, next step, end, replay, speed ×1/×3, and a sentence that says what the step did; a `view` step lights its console line. Reduced motion: starts paused, no movement. Development only: the example level 3.4 (#/sort-join-terrain) to see it before act 2.

Unresolved: drums (workflow outputs, ADR 0018) and process modules (act 4) in the Flow band, campaign screen, export/import (step 7).

## Direction contract

THESIS: The player's code is the hero and the plot's data sits beside it as real tiles; the screen refuses the IDE-with-tabbed-panes default (instructions tab, code tab, output tab). The console is the one dark surface: a resizable terminal panel docked under the editor (owner request, #136).

OWN-WORLD: Cool grey ground, white paper panels, an ink rail; one green action colour for Run and certified states; a hue per scale of the story on the act number; pollutant colours as thin bars with a pattern each. Jost for the interface voice, JetBrains Mono only for code, tile ids and numbers. Pill buttons, tile chips with a terrain tint and an ink outline, hairline separators, no cards inside cards.

STORY: The player reads the briefing, sees the plot's tiles, writes Groovy, runs with Ctrl+Enter, reads the console and the checks that say what is missing; each hint shows its cost before opening; success stamps the level "certifiée", then the story goes on and the next level opens.

FIRST VIEWPORT: 1440x900, light. Left: ink rail of acts (72px) and the act's level list (240px). Top: level number in mono in the act hue, the goal sentence, Hint pill with its cost, green Run pill with its shortcut at top right. Body: the editor fills the left 60%; the right column holds the departure band (tile chips) above the console and check results.

FIRST VIEWPORT, AFTER A RUN WITH CHANNELS: the Flow band fills the top two thirds of the left column (editor below, reduced, never gone), the plan centred at full or reduced scale (never under 80 %, it scrolls past that), the play controls and the step sentence at its foot; the right column narrows to a third.

FORM: code-led build of the confirmed shape brief, position 1. seed:0d06ac8717351c4b. Signature interaction: a printed console line lights the tile chips it names; in the Flow band, a `view` step lights its console line and a hovered tile token lights its chip. Motion grammar: in the Flow band the motion is the content (tokens slide along the links at the pace of the trace, emerge from the station that emitted them, fade when used); console lines settle in; one authored moment, the "certifiée" stamp landing on success; reduced motion shows it without movement.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
